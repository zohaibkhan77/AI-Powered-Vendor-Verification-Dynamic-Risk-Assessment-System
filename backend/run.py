from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from flask_jwt_extended import JWTManager, create_access_token, jwt_required, get_jwt_identity, get_jwt
from datetime import timedelta, datetime
import pandas as pd
import os
import json
import logging
import threading
import time
from werkzeug.utils import secure_filename
from app.database import init_db
from app.models import db, Vendor, RiskScore, LogEntry, Admin, VendorRiskHistory, RiskDriftAlert, ProductScanReport
from app.schemas import VendorCreate, AccessDecisionRequest
from app.ml_model import risk_model
from app.cbac import cbac_engine
from app.dynamic_risk import dynamic_risk_engine
from app.logging_utils import audit_logger
from app.ntn_verification_engine import ntn_engine
from app.business_verifier import business_verifier
from app.sector_risk_scorer import sector_scorer
from app.pakistan_verification_system import pakistan_verification
from app.models import VerificationHistory
from app.face_recognition.inference import FaceVerifier
from app.models import Invoice, Deliverable, Notification, SupportTicket
from werkzeug.security import generate_password_hash, check_password_hash
from sqlalchemy import text, func

# Initialize Flask app
app = Flask(__name__)
CORS(app)

# Initialize Face Verifier
face_verifier = FaceVerifier()

# Configuration
app.config.from_pyfile('config.py', silent=True)

# File upload configuration
UPLOAD_FOLDER = 'uploads'
ALLOWED_EXTENSIONS = {'pdf', 'png', 'jpg', 'jpeg', 'doc', 'docx', 'txt'}
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

def _extract_scan_risk_score_from_text(text):
    import re

    if not text:
        return None

    t = " ".join(str(text).replace("\r", " ").replace("\n", " ").split()).lower()

    patterns = [
        r"(risk\s*score|overall\s*risk|final\s*risk|security\s*score)\D{0,30}(\d{1,3}(?:\.\d+)?)\s*(%|/100)?",
        r"(\d{1,3}(?:\.\d+)?)\s*/\s*100",
        r"(\d{1,3}(?:\.\d+)?)\s*%",
    ]

    for p in patterns:
        m = re.search(p, t)
        if not m:
            continue
        num = m.group(m.lastindex)
        try:
            val = float(num)
        except Exception:
            continue
        if 0.0 <= val <= 100.0:
            if val <= 1.0 and "/100" not in m.group(0) and "%" not in m.group(0) and "risk" in m.group(0):
                return float(val * 100.0)
            return float(val)
    return None

def _extract_scan_risk_score_from_file(filepath):
    ext = os.path.splitext(filepath)[1].lower().lstrip(".")
    text = ""
    try:
        if ext == "txt":
            with open(filepath, "r", encoding="utf-8", errors="ignore") as f:
                text = f.read()
        elif ext == "pdf":
            try:
                from PyPDF2 import PdfReader
                reader = PdfReader(filepath)
                parts = []
                for page in reader.pages[:10]:
                    try:
                        parts.append(page.extract_text() or "")
                    except Exception:
                        parts.append("")
                text = "\n".join(parts)
            except Exception:
                text = ""
        elif ext in {"docx", "doc"}:
            try:
                from docx import Document
                doc = Document(filepath)
                text = "\n".join([p.text for p in doc.paragraphs if p.text])
            except Exception:
                text = ""
    except Exception:
        text = ""

    return _extract_scan_risk_score_from_text(text)

def _combine_risk_with_scan_score(previous_risk_score, scan_score, max_scan_score=100.0, weight_previous=0.7, weight_scan=0.3):
    prev = float(previous_risk_score if previous_risk_score is not None else 0.5)
    prev = max(0.0, min(1.0, prev))

    max_score = float(max_scan_score) if max_scan_score else 100.0
    if max_score <= 0:
        max_score = 100.0

    s = float(scan_score if scan_score is not None else 0.0)
    s = max(0.0, min(max_score, s))
    normalized_scan = s / max_score
    normalized_scan = max(0.0, min(1.0, normalized_scan))

    w_prev = float(weight_previous)
    w_scan = float(weight_scan)
    total = w_prev + w_scan
    if total <= 0:
        w_prev, w_scan, total = 0.7, 0.3, 1.0
    w_prev /= total
    w_scan /= total

    final_score = (prev * w_prev) + (normalized_scan * w_scan)
    final_score = max(0.0, min(1.0, final_score))

    return final_score, normalized_scan, w_prev, w_scan, max_score

MAX_FAILED_LOGIN_ATTEMPTS = 4
ACCOUNT_LOCK_MINUTES = 15

def _is_locked(user):
    try:
        until = getattr(user, "locked_until", None)
        if until is None:
            return False, None
        now = datetime.utcnow()
        if until > now:
            remaining = int((until - now).total_seconds())
            return True, max(0, remaining)
    except Exception:
        pass
    return False, None

def _register_failed_login(user):
    try:
        attempts = int(getattr(user, "failed_login_attempts", 0) or 0) + 1
        user.failed_login_attempts = attempts
        if attempts >= MAX_FAILED_LOGIN_ATTEMPTS:
            user.locked_until = datetime.utcnow() + timedelta(minutes=ACCOUNT_LOCK_MINUTES)
        db.session.commit()
        return attempts, getattr(user, "locked_until", None)
    except Exception:
        db.session.rollback()
        return None, None

def _reset_login_failures(user):
    try:
        user.failed_login_attempts = 0
        user.locked_until = None
        db.session.commit()
    except Exception:
        db.session.rollback()

# Initialize extensions
init_db(app)
jwt = JWTManager(app)

# Ensure Admin User Exists (Permanent Fix)
with app.app_context():
    try:
        from app.ensure_admin import ensure_admin_exists
        # Create tables first just in case
        db.create_all()
        db.session.execute(text("ALTER TABLE vendors ADD COLUMN IF NOT EXISTS risk_trend_status VARCHAR(30) DEFAULT 'Normal'"))
        db.session.execute(text("ALTER TABLE vendors ADD COLUMN IF NOT EXISTS failed_login_attempts INTEGER DEFAULT 0"))
        db.session.execute(text("ALTER TABLE vendors ADD COLUMN IF NOT EXISTS locked_until TIMESTAMP NULL"))
        db.session.execute(text("ALTER TABLE admins ADD COLUMN IF NOT EXISTS failed_login_attempts INTEGER DEFAULT 0"))
        db.session.execute(text("ALTER TABLE admins ADD COLUMN IF NOT EXISTS locked_until TIMESTAMP NULL"))
        db.session.execute(text("ALTER TABLE deliverables ADD COLUMN IF NOT EXISTS product_name VARCHAR(120)"))
        db.session.execute(text("ALTER TABLE deliverables ADD COLUMN IF NOT EXISTS product_description TEXT"))
        db.session.execute(text("ALTER TABLE deliverables ADD COLUMN IF NOT EXISTS quantity INTEGER"))
        db.session.execute(text("ALTER TABLE deliverables ADD COLUMN IF NOT EXISTS general_info TEXT"))
        db.session.execute(text("ALTER TABLE deliverables ADD COLUMN IF NOT EXISTS picture_path VARCHAR(255)"))
        db.session.commit()
        ensure_admin_exists()
    except Exception as e:
        print(f"Startup Error: {e}")

def _run_risk_drift_detection():
    with app.app_context():
        lock_key = 921337041
        try:
            locked = db.session.execute(text("SELECT pg_try_advisory_lock(:k)"), {"k": lock_key}).scalar()
            if not locked:
                return

            vendors = Vendor.query.all()
            for vendor in vendors:
                history = VendorRiskHistory.query.filter_by(vendor_id=str(vendor.id))\
                    .order_by(VendorRiskHistory.created_at.desc()).limit(5).all()

                if len(history) < 5:
                    continue

                history = list(reversed(history))
                scores = [h.risk_score for h in history]

                if scores[0] < scores[1] < scores[2] < scores[3] < scores[4]:
                    existing = RiskDriftAlert.query.filter_by(
                        vendor_id=str(vendor.id),
                        alert_type="consecutive_increase_5",
                        resolved=False
                    ).first()
                    if existing:
                        continue

                    alert = RiskDriftAlert(
                        vendor_id=str(vendor.id),
                        alert_type="consecutive_increase_5",
                        message=f"Risk increased for 5 consecutive entries. Scores: {', '.join([f'{s:.3f}' for s in scores])}"
                    )
                    db.session.add(alert)
                    vendor.risk_trend_status = "Risk Increasing"
                    db.session.commit()
        finally:
            try:
                db.session.execute(text("SELECT pg_advisory_unlock(:k)"), {"k": lock_key})
                db.session.commit()
            except Exception:
                db.session.rollback()

def _start_risk_drift_scheduler():
    def loop():
        while True:
            now = datetime.now()
            next_run = now.replace(hour=1, minute=0, second=0, microsecond=0)
            if next_run <= now:
                next_run = next_run + timedelta(days=1)
            time.sleep(max(1, int((next_run - now).total_seconds())))
            _run_risk_drift_detection()

    t = threading.Thread(target=loop, daemon=True)
    t.start()

_start_risk_drift_scheduler()

# API Routes
@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({"status": "healthy", "message": "AVRAS Backend Running"})

@app.route('/api/login', methods=['POST'])
def login():
    """Unified Login for Admin and Vendor"""
    try:
        data = request.get_json()
        username = data.get('username') # Email for vendor, Username for admin
        password = data.get('password')
        
        if not username or not password:
            return jsonify({"error": "Username and password required"}), 400
            
        # 1. Check Admin
        admin = Admin.query.filter_by(username=username).first()
        if admin:
            locked, remaining = _is_locked(admin)
            if locked:
                audit_logger.log_action(
                    vendor_id=None,
                    action="login_blocked_locked",
                    details=f"Admin account locked: {username}",
                    ip_address=request.remote_addr,
                    actor_role="admin"
                )
                return jsonify({"error": f"Account locked. Try again in {remaining} seconds."}), 403

        if admin and check_password_hash(admin.password_hash, password):
            _reset_login_failures(admin)
            access_token = create_access_token(
                identity=str(admin.id),
                additional_claims={'role': 'admin', 'username': admin.username, 'id': admin.id}
            )
            
            audit_logger.log_action(
                vendor_id=None, # System/Admin
                action="login_success",
                details=f"Admin login: {username}",
                ip_address=request.remote_addr,
                actor_role="admin"
            )
            
            return jsonify({
                "message": "Login successful",
                "token": access_token,
                "role": "admin",
                "username": admin.username
            })

        if admin:
            attempts, lock_until = _register_failed_login(admin)
            if lock_until and lock_until > datetime.utcnow():
                audit_logger.log_action(
                    vendor_id=None,
                    action="account_locked",
                    details=f"Admin account locked after failed attempts: {username}",
                    ip_address=request.remote_addr,
                    actor_role="admin",
                    metadata_info={"failed_attempts": attempts, "locked_until": lock_until.isoformat() if hasattr(lock_until, "isoformat") else str(lock_until)}
                )
                return jsonify({"error": "Account locked due to multiple failed login attempts. Try again later."}), 403
            
        # 2. Check Vendor
        vendor = Vendor.query.filter_by(email=username).first()
        if vendor:
            locked, remaining = _is_locked(vendor)
            if locked:
                audit_logger.log_action(
                    vendor_id=vendor.id,
                    action="login_blocked_locked",
                    details=f"Vendor account locked: {vendor.email}",
                    ip_address=request.remote_addr,
                    actor_role="vendor"
                )
                return jsonify({"error": f"Account locked. Try again in {remaining} seconds."}), 403

            # Check password if set
            if vendor.password_hash and check_password_hash(vendor.password_hash, password):
                _reset_login_failures(vendor)
                access_token = create_access_token(
                    identity=str(vendor.id),
                    additional_claims={'role': 'vendor', 'username': vendor.name, 'id': vendor.id}
                )
                
                audit_logger.log_action(
                    vendor_id=vendor.id,
                    action="login_success",
                    details=f"Vendor login: {vendor.name}",
                    ip_address=request.remote_addr,
                    actor_role="vendor"
                )
                
                return jsonify({
                    "message": "Login successful",
                    "token": access_token,
                    "role": "vendor",
                    "vendor_id": vendor.id,
                    "username": vendor.name
                })

            attempts, lock_until = _register_failed_login(vendor)
            if lock_until and lock_until > datetime.utcnow():
                audit_logger.log_action(
                    vendor_id=vendor.id,
                    action="account_locked",
                    details=f"Vendor account locked after failed attempts: {vendor.email}",
                    ip_address=request.remote_addr,
                    actor_role="vendor",
                    metadata_info={"failed_attempts": attempts, "locked_until": lock_until.isoformat() if hasattr(lock_until, "isoformat") else str(lock_until)}
                )
                return jsonify({"error": "Account locked due to multiple failed login attempts. Try again later."}), 403

        # Failed
        audit_logger.log_action(
            vendor_id=None, # Unknown user
            action="login_failed",
            details=f"Failed login attempt for: {username}",
            ip_address=request.remote_addr,
            actor_role="unknown"
        )
        return jsonify({"error": "Invalid credentials"}), 401

    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/forgot_password', methods=['POST'])
def forgot_password():
    """Request a password reset"""
    try:
        data = request.get_json()
        email = data.get('email')
        
        if not email:
            return jsonify({"error": "Email is required"}), 400
            
        # Find vendor or admin
        user = Vendor.query.filter_by(email=email).first()
        if not user:
            # For security reasons, don't reveal if email exists
            return jsonify({"message": "If your email is registered, you will receive a reset code."}), 200
            
        # In a real system, generate a token and send an email
        # For demo, we just return success
        return jsonify({
            "message": "Reset code sent to your email.",
            "demo_code": "123456" # Hardcoded for demo
        }), 200
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/reset_password', methods=['POST'])
def reset_password():
    """Reset password using code"""
    try:
        data = request.get_json()
        email = data.get('email')
        new_password = data.get('new_password')
        code = data.get('code')
        
        if not email or not new_password or not code:
            return jsonify({"error": "Email, new password, and code are required"}), 400
            
        if code != "123456":
            return jsonify({"error": "Invalid reset code"}), 400
            
        user = Vendor.query.filter_by(email=email).first()
        if not user:
            return jsonify({"error": "User not found"}), 404
            
        user.password_hash = generate_password_hash(new_password)
        db.session.commit()
        
        audit_logger.log_action(
            vendor_id=user.id,
            action="password_reset",
            details=f"Password reset for {email}",
            ip_address=request.remote_addr,
            actor_role="vendor"
        )
        
        return jsonify({"message": "Password updated successfully"}), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500

@app.route('/api/register_vendor', methods=['POST'])
def register_vendor():
    """Register a new vendor and calculate risk score"""
    try:
        data = request.get_json()
        
        # Check if vendor with same name already exists
        existing_vendor = Vendor.query.filter_by(name=data.get('name')).first()
        if existing_vendor:
            return jsonify({"error": f"Vendor with name '{data.get('name')}' already exists"}), 409

        # Validate Password
        password = data.get('password')
        if not password:
            return jsonify({"error": "Password is required"}), 400
        password_hash = generate_password_hash(password)

        # ===== ADD THIS CODE BLOCK =====
        # Convert all string numbers to actual numbers
        numeric_fields = ['years_in_business', 'employee_count', 'annual_revenue', 'previous_breaches']
        for field in numeric_fields:
            if field in data and isinstance(data[field], str):
                try:
                    # Remove any commas
                    cleaned = data[field].replace(',', '')
                    if '.' in cleaned:
                        data[field] = float(cleaned)
                    else:
                        data[field] = int(cleaned)
                except:
                    data[field] = 0
        
        # Convert kyc_status to boolean if it's a string
        if 'kyc_status' in data and isinstance(data['kyc_status'], str):
            data['kyc_status'] = data['kyc_status'].lower() in ['true', 'yes', '1', 'on']
        # ===== END ADDED CODE =====
        
        # Create vendor
        vendor = Vendor(
            name=data['name'],
            email=data['email'],
            password_hash=password_hash, # Secure password
            role='vendor', # Explicit role
            company=data.get('company', ''),
            category=data['category'],
            country=data.get('country', 'Unknown'),
            kyc_status=data.get('kyc_status', False),
            certifications=data.get('certifications', {}),
            years_in_business=data.get('years_in_business', 0),
            employee_count=data.get('employee_count', 0),
            annual_revenue=data.get('annual_revenue', 0),
            previous_breaches=data.get('previous_breaches', 0),
            # Pakistan-specific fields
            vendor_ntn=data.get('vendor_ntn'),
            city=data.get('city')
        )
        
        # Set document status
        vendor.document_status = 'pending' if data.get('documents_uploaded') else 'not_submitted'
        
        db.session.add(vendor)
        db.session.flush()  # Get vendor ID without committing
        
        # Run Pakistan verification if NTN or business name provided
        if data.get('vendor_ntn') or data.get('company') or data.get('name'):
            try:
                pakistan_verification_result = pakistan_verification.complete_verification({
                    'ntn': data.get('vendor_ntn'),
                    'name': data.get('name'),
                    'company': data.get('company'),
                    'city': data.get('city'),
                    'sector': data.get('sector') or data.get('category'),
                    'employee_count': data.get('employee_count'),
                    'annual_revenue': data.get('annual_revenue')
                })
                vendor.pakistan_verification_result = pakistan_verification_result
                if pakistan_verification_result.get('sector_risk'):
                    vendor.sector_risk_score = pakistan_verification_result.get('sector_risk', {}).get('final_risk')
            except Exception as e:
                print(f"Pakistan verification error: {e}")
                # Continue registration even if verification fails
        
        # Prepare features for risk prediction
        features = {
            'years_in_business': vendor.years_in_business,
            'employee_count': vendor.employee_count,
            'annual_revenue': min(vendor.annual_revenue, 10000000),  # Cap for normalization
            'previous_breaches': vendor.previous_breaches,
            'kyc_status': 1 if vendor.kyc_status else 0,
            'certification_count': len(vendor.certifications),
            'country_risk': 0.5,  # Default, could be enhanced with country risk database
            'document_status': vendor.document_status
        }
        
        # Calculate base risk score (0.0 to 1.0)
        # We start with 0.5 as neutral baseline
        risk_score = 0.5 
        
        # Adjust based on Pakistan Verification Results
        if vendor.pakistan_verification_result:
            pvr = vendor.pakistan_verification_result
            
            # 1. NTN Verification Impact
            if pvr.get('ntn_verification'):
                ntn_res = pvr['ntn_verification']
                if ntn_res.get('verified'):
                    # Verified NTN reduces risk
                    risk_score -= 0.15
                    # High similarity name match reduces further
                    if ntn_res.get('similarity', 0) > 0.8:
                        risk_score -= 0.05
                else:
                    # Failed NTN check increases risk
                    risk_score += 0.2
            
            # 2. Business Verification Impact
            if pvr.get('business_verification'):
                biz_res = pvr['business_verification']
                if biz_res.get('verified'):
                    # Verified Business reduces risk
                    risk_score -= 0.1
                    # High confidence match
                    if biz_res.get('confidence', 0) > 0.8:
                        risk_score -= 0.05
                else:
                    # If they claimed a business name but we couldn't find it at all
                    if vendor.company and not biz_res.get('verified'):
                        risk_score += 0.1
            
            # 3. Sector Risk Impact
            if pvr.get('sector_risk'):
                sector_risk = pvr['sector_risk'].get('final_risk', 0.3)
                # If sector is high risk (e.g. > 0.5), we pull the vendor risk up towards it
                if sector_risk > 0.5:
                    risk_score = (risk_score + sector_risk) / 2
                
        # risk_score = risk_model.predict_risk(features) # Previous ML prediction (commented out for deterministic logic)
        
        # Clamp Score
        risk_score = max(0.0, min(1.0, risk_score))
        
        # Save risk score
        risk_entry = RiskScore(vendor_id=vendor.id, score=risk_score, features_used=features)
        db.session.add(risk_entry)
        
        # Commit everything
        db.session.commit()
        
        # Log the registration
        audit_logger.log_action(
            vendor_id=vendor.id,
            action="vendor_registration",
            details=f"Vendor {vendor.name} registered with risk score {risk_score:.3f}",
            ip_address=request.remote_addr,
            user_agent=request.user_agent.string,
            actor_role="vendor",
            metadata_info={"initial_risk_score": risk_score, "risk_level": risk_entry.risk_level}
        )
        
        return jsonify({
            "message": "Vendor registered successfully",
            "vendor_id": vendor.id,
            "risk_score": risk_score,
            "risk_level": risk_entry.risk_level
        }), 201
        
    except IntegrityError as e:
        db.session.rollback()
        return jsonify({"error": "Vendor with this name already exists"}), 409
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 400

@app.route('/api/vendors', methods=['GET'])
def get_vendors():
    """Get all vendors with their latest risk scores"""
    try:
        vendors = Vendor.query.all()
        result = []
        
        for vendor in vendors:
            latest_risk = RiskScore.query.filter_by(vendor_id=vendor.id)\
                .order_by(RiskScore.created_at.desc()).first()
            
            result.append({
                "id": vendor.id,
                "name": vendor.name,
                "email": vendor.email,
                "company": vendor.company,
                "category": vendor.category,
                "risk_score": latest_risk.score if latest_risk else None,
                "risk_level": latest_risk.risk_level if latest_risk else "unknown",
                "registration_date": vendor.registration_date.isoformat(),
                "document_status": vendor.document_status,
                "verification_notes": vendor.verification_notes,
                "verified_by": vendor.verified_by,
                "verification_date": vendor.verification_date.isoformat() if vendor.verification_date else None,
                # Added fields for detailed view
                "country": vendor.country,
                "city": vendor.city,
                "vendor_ntn": vendor.vendor_ntn,
                "years_in_business": vendor.years_in_business,
                "employee_count": vendor.employee_count,
                "annual_revenue": vendor.annual_revenue,
                "previous_breaches": vendor.previous_breaches,
                "certifications": vendor.certifications,
                "document_paths": vendor.document_paths,
                "pakistan_verification_result": vendor.pakistan_verification_result
            })
        
        return jsonify(result)
    
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/vendors/<int:vendor_id>', methods=['GET'])
def get_vendor(vendor_id):
    """Get a single vendor by ID with their latest risk score"""
    try:
        vendor = Vendor.query.get(vendor_id)
        
        if not vendor:
            return jsonify({"error": "Vendor not found"}), 404
        
        latest_risk = RiskScore.query.filter_by(vendor_id=vendor.id)\
            .order_by(RiskScore.created_at.desc()).first()
        
        result = {
            "id": vendor.id,
            "name": vendor.name,
            "email": vendor.email,
            "company": vendor.company,
            "category": vendor.category,
            "country": vendor.country,
            "kyc_status": vendor.kyc_status,
            "years_in_business": vendor.years_in_business,
            "employee_count": vendor.employee_count,
            "annual_revenue": vendor.annual_revenue,
            "previous_breaches": vendor.previous_breaches,
            "risk_score": latest_risk.score if latest_risk else None,
            "risk_level": latest_risk.risk_level if latest_risk else "unknown",
            "registration_date": vendor.registration_date.isoformat(),
            "document_status": vendor.document_status,
            "document_paths": vendor.document_paths,
            "verification_notes": vendor.verification_notes,
            "verified_by": vendor.verified_by,
            "verification_date": vendor.verification_date.isoformat() if vendor.verification_date else None,
            "access_overrides": vendor.access_overrides or {}
        }
        
        return jsonify(result)
    
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/access_decision', methods=['POST'])
def access_decision():
    """Make access control decision based on context"""
    try:
        data = request.get_json()
        vendor_id = data['vendor_id']
        action = data['action']
        ip_address = data.get('ip_address', request.remote_addr)
        
        # 1. Get Context Data from Audit Logs
        # Use internal method to get accurate count from logs
        real_req_count = audit_logger._get_request_count(vendor_id)
        
        # 2. Get Current Risk
        latest_risk = RiskScore.query.filter_by(vendor_id=vendor_id).order_by(RiskScore.created_at.desc()).first()
        current_score = latest_risk.score if latest_risk else 0.5
        
        # 3. Dynamic Assessment
        context = {
            'ip_address': ip_address,
            'request_count': real_req_count
        }
        new_score, reasons = dynamic_risk_engine.calculate_dynamic_risk(current_score, context)
        
        # 4. Update Risk if changed
        # We only update if it increases risk or significantly changes it to avoid spamming DB
        if new_score > current_score:
             features = latest_risk.features_used if latest_risk else {}
             features['dynamic_reasons'] = reasons
             
             new_risk_entry = RiskScore(
                 vendor_id=vendor_id, 
                 score=new_score, 
                 features_used=features
             )
             db.session.add(new_risk_entry)
             db.session.commit()
             
             # Log the risk update
             audit_logger.log_action(
                vendor_id=vendor_id,
                action="risk_update_dynamic",
                details=f"Risk adjusted from {current_score:.3f} to {new_score:.3f}. Reasons: {', '.join(reasons)}",
                ip_address=ip_address,
                actor_role="system",
                metadata_info={"old_score": current_score, "new_score": new_score}
             )

        # 5. CBAC Decision (will use the new score if we updated it, or current)
        decision = cbac_engine.evaluate_access(
            vendor_id=vendor_id,
            action=action,
            ip_address=ip_address,
            request_count=real_req_count
        )
        
        # Log the access decision
        audit_logger.log_action(
            vendor_id=vendor_id,
            action="access_decision",
            details=f"Action: {action}, Decision: {decision['decision']}, Reason: {decision['reason']}",
            ip_address=ip_address,
            actor_role="system",
            metadata_info=decision
        )
        
        return jsonify(decision)
    
    except Exception as e:
        return jsonify({"error": str(e)}), 400

@app.route('/api/vendors/<int:vendor_id>/access', methods=['POST'])
def update_vendor_access(vendor_id):
    """Update vendor access overrides (Admin only)"""
    try:
        data = request.get_json()
        vendor = Vendor.query.get(vendor_id)
        
        if not vendor:
            return jsonify({"error": "Vendor not found"}), 404
            
        # overrides format: {"view_data": "allow", "delete_data": "deny"}
        vendor.access_overrides = data.get('overrides', {})
        db.session.commit()
        
        audit_logger.log_action(
            vendor_id=vendor_id,
            action="access_update",
            details=f"Access overrides updated: {vendor.access_overrides}",
            ip_address=request.remote_addr,
            actor_role="admin",
            metadata_info={"overrides": vendor.access_overrides}
        )
        
        return jsonify({
            "message": "Access permissions updated",
            "overrides": vendor.access_overrides
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500

@app.route('/api/logs', methods=['GET'])
def get_logs():
    """Get audit logs with integrity verification"""
    try:
        vendor_id = request.args.get('vendor_id', type=int)
        
        # Verify log integrity using the new stricter method
        integrity_status, message = audit_logger.verify_audit_chain(vendor_id)
        
        query = LogEntry.query
        if vendor_id:
            query = query.filter_by(vendor_id=vendor_id)
        
        logs = query.order_by(LogEntry.timestamp.desc()).limit(100).all()
        
        log_data = []
        for log in logs:
            log_data.append({
                "id": log.id,
                "vendor_id": log.vendor_id,
                "action": log.action,
                "details": log.details,
                "ip_address": log.ip_address,
                "geo_location": log.geo_location or "Unknown",
                "request_count": log.request_count or 1,
                "resource_name": log.resource_name or "N/A",
                "resource_access_count": log.resource_access_count or 0,
                "timestamp": log.timestamp.isoformat(),
                "actor_role": log.actor_role,
                "previous_hash": log.previous_hash[:16] + "..." if log.previous_hash else "N/A",
                "current_hash": log.current_hash[:16] + "..." if log.current_hash else "N/A",
                "tamper_proof": "✅" if log.current_hash == log.calculate_hash() else "❌"
            })
        
        return jsonify({
            "integrity_check": message,
            "logs_valid": integrity_status == "VALID",
            "integrity_status": integrity_status,
            "logs": log_data
        })
    
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/admin/simulate-log-tamper', methods=['POST'])
def simulate_log_tamper():
    """
    ⚠️ DEMO ONLY: Manually corrupts a log entry to demonstrate tamper detection.
    """
    try:
        # Get the latest log or a specific one
        log = LogEntry.query.order_by(LogEntry.timestamp.desc()).first()
        if not log:
            return jsonify({"error": "No logs found to tamper"}), 404
        
        # Maliciously edit the data without updating hash
        original_details = log.details
        log.details = f"{original_details} [TAMPERED BY ATTACKER]"
        
        # DO NOT update current_hash (Simulating a direct DB hack)
        # db.session.commit() saves the change
        db.session.commit()
        
        return jsonify({
            "message": "🚨 LOG TAMPERED SUCCESSFULLY!",
            "log_id": log.id,
            "details": "The latest log entry was modified without updating its cryptographic hash. Run verification to detect this.",
            "tampered_content": log.details
        })
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/upload_document', methods=['POST'])
def upload_document():
    """Upload vendor documents"""
    try:
        vendor_id = request.form.get('vendor_id')
        document_type = request.form.get('type')  # license, certificate, kyc, etc.
        
        if 'file' not in request.files:
            return jsonify({"error": "No file provided"}), 400
        
        file = request.files['file']
        
        if file.filename == '':
            return jsonify({"error": "No file selected"}), 400
        
        if file and allowed_file(file.filename):
            # Create vendor-specific folder
            vendor_folder = os.path.join(app.config['UPLOAD_FOLDER'], f'vendor_{vendor_id}')
            os.makedirs(vendor_folder, exist_ok=True)
            
            # Secure filename and save
            filename = secure_filename(f"{document_type}_{file.filename}")
            filepath = os.path.join(vendor_folder, filename)
            file.save(filepath)
            
            # Update vendor record
            vendor = Vendor.query.get(vendor_id)
            if not vendor:
                return jsonify({"error": "Vendor not found"}), 404
            
            # Use SQLAlchemy's flag_modified or a dict copy to ensure JSON updates persist
            # If document_paths is None, init it
            current_paths = dict(vendor.document_paths) if vendor.document_paths else {}
            current_paths[document_type] = filepath
            vendor.document_paths = current_paths
            
            # Also update the status if both docs are present
            if 'selfie' in current_paths and 'cnic' in current_paths:
                vendor.document_status = 'pending'
            
            from sqlalchemy.orm.attributes import flag_modified
            flag_modified(vendor, "document_paths")
            
            db.session.commit()
            
            # Log the upload
            audit_logger.log_action(
                vendor_id=vendor_id,
                action="document_upload",
                details=f"Uploaded {document_type}: {filename}",
                ip_address=request.remote_addr,
                actor_role="vendor",
                metadata_info={"document_type": document_type, "filename": filename},
                resource_name=document_type # Track resource usage
            )
            
            return jsonify({
                "message": "Document uploaded successfully",
                "filepath": filepath,
                "document_type": document_type
            }), 200
        
        return jsonify({"error": "File type not allowed"}), 400
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/vendor/<int:vendor_id>/document/<string:doc_type>', methods=['GET'])
def get_vendor_document(vendor_id, doc_type):
    """Serve vendor uploaded documents"""
    try:
        vendor = Vendor.query.get(vendor_id)
        if not vendor or not vendor.document_paths:
            return jsonify({"error": "Document not found"}), 404
            
        filepath = vendor.document_paths.get(doc_type)
        if not filepath:
            return jsonify({"error": "Document not found"}), 404
            
        # Handle path differences (Windows vs Linux) and relative paths
        # filepath is stored as "uploads/vendor_X/filename" or similar
        abs_path = os.path.abspath(filepath)
        directory = os.path.dirname(abs_path)
        filename = os.path.basename(abs_path)
        
        return send_from_directory(directory, filename)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# Scan Reports API Endpoints (Admin Only)
@app.route('/api/admin/scan_reports/upload', methods=['POST'])
@jwt_required()
def upload_scan_report():
    """Upload a scan report and update vendor risk score (Admin Only)"""
    claims = get_jwt()
    if claims.get('role') != 'admin':
        return jsonify({"error": "Admin access required"}), 403
        
    try:
        vendor_id = request.form.get('vendor_id')
        product_id = request.form.get('product_id')
        report_name = request.form.get('report_name')
        raw_score = request.form.get('extracted_risk_score')
        extracted_risk_score = None
        if raw_score is not None and str(raw_score).strip() != "":
            extracted_risk_score = float(raw_score)
        uploaded_by = claims.get('username', 'Admin')
        
        if 'file' not in request.files:
            return jsonify({"error": "No file provided"}), 400
            
        file = request.files['file']
        if file.filename == '' or not allowed_file(file.filename):
            return jsonify({"error": "Invalid file"}), 400
            
        # Create storage folder
        scan_folder = os.path.join(app.config['UPLOAD_FOLDER'], f'vendor_{vendor_id}', 'scan_reports')
        os.makedirs(scan_folder, exist_ok=True)
        
        filename = secure_filename(f"scan_{product_id}_{file.filename}")
        filepath = os.path.join(scan_folder, filename)
        file.save(filepath)

        if extracted_risk_score is None:
            extracted_risk_score = _extract_scan_risk_score_from_file(filepath)
            if extracted_risk_score is None:
                try:
                    if os.path.exists(filepath):
                        os.remove(filepath)
                except Exception:
                    pass
                return jsonify({
                    "error": "Could not extract risk score from report. Please provide Risk Score (0-100)."
                }), 400

        extracted_risk_score = max(0.0, min(100.0, float(extracted_risk_score)))
        
        # Save to DB
        report = ProductScanReport(
            vendor_id=vendor_id,
            product_id=product_id,
            report_name=report_name,
            extracted_risk_score=extracted_risk_score,
            uploaded_by=uploaded_by,
            file_path=filepath
        )
        db.session.add(report)
        db.session.flush()
        
        # Update Vendor Risk Score
        vendor = Vendor.query.get(vendor_id)
        if vendor:
            latest_risk = RiskScore.query.filter_by(vendor_id=vendor_id)\
                .order_by(RiskScore.created_at.desc()).first()
            
            base_ai_score = latest_risk.score if latest_risk else 0.5
            if latest_risk and isinstance(latest_risk.features_used, dict):
                if latest_risk.features_used.get("update_type") == "scan_report_integration":
                    base_ai_score = latest_risk.features_used.get("base_ai_score", latest_risk.features_used.get("previous_ai_score", base_ai_score))
            
            final_risk_score, normalized_scan_score, w_prev, w_scan, max_scan_score = _combine_risk_with_scan_score(
                previous_risk_score=base_ai_score,
                scan_score=extracted_risk_score,
                max_scan_score=100.0,
                weight_previous=0.7,
                weight_scan=0.3
            )
            
            # Save new risk score
            new_risk = RiskScore(
                vendor_id=vendor_id,
                score=final_risk_score,
                features_used={
                    "previous_ai_score": base_ai_score,
                    "base_ai_score": base_ai_score,
                    "scan_report_score": normalized_scan_score,
                    "scan_report_raw_score": extracted_risk_score,
                    "scan_report_max_score": max_scan_score,
                    "scan_weight_previous": w_prev,
                    "scan_weight": w_scan,
                    "report_id": report.id,
                    "update_type": "scan_report_integration"
                }
            )
            db.session.add(new_risk)
            
            # Log action
            audit_logger.log_action(
                vendor_id=vendor_id,
                action="scan_report_upload",
                details=f"Scan report '{report_name}' uploaded. Risk updated to {final_risk_score:.3f}",
                ip_address=request.remote_addr,
                actor_role="admin",
                metadata_info={
                    "report_name": report_name,
                    "scan_score": extracted_risk_score,
                    "final_risk": final_risk_score
                }
            )
            
        db.session.commit()
        return jsonify({
            "message": "Scan report uploaded and risk score updated",
            "report_id": report.id,
            "extracted_risk_score": extracted_risk_score,
            "final_risk_score": final_risk_score if vendor else None
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500

@app.route('/api/admin/scan_reports', methods=['GET'])
@jwt_required()
def get_all_scan_reports():
    """Get all scan reports (Admin Only)"""
    claims = get_jwt()
    if claims.get('role') != 'admin':
        return jsonify({"error": "Admin access required"}), 403
        
    try:
        reports = ProductScanReport.query.order_by(ProductScanReport.created_at.desc()).all()
        result = []
        for r in reports:
            vendor = Vendor.query.get(r.vendor_id)
            result.append({
                "id": r.id,
                "vendor_id": r.vendor_id,
                "vendor_name": vendor.name if vendor else "Unknown",
                "product_id": r.product_id,
                "report_name": r.report_name,
                "extracted_risk_score": r.extracted_risk_score,
                "uploaded_by": r.uploaded_by,
                "created_at": r.created_at.isoformat(),
                "file_path": r.file_path
            })
        return jsonify(result)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/admin/scan_reports/vendor/<int:vendor_id>', methods=['GET'])
@jwt_required()
def get_vendor_scan_reports(vendor_id):
    """Get scan reports for a specific vendor (Admin Only)"""
    claims = get_jwt()
    if claims.get('role') != 'admin':
        return jsonify({"error": "Admin access required"}), 403
        
    try:
        reports = ProductScanReport.query.filter_by(vendor_id=str(vendor_id)).order_by(ProductScanReport.created_at.desc()).all()
        result = []
        for r in reports:
            result.append({
                "id": r.id,
                "vendor_id": r.vendor_id,
                "product_id": r.product_id,
                "report_name": r.report_name,
                "extracted_risk_score": r.extracted_risk_score,
                "uploaded_by": r.uploaded_by,
                "created_at": r.created_at.isoformat(),
                "file_path": r.file_path
            })
        return jsonify(result)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/admin/scan_reports/<int:report_id>', methods=['DELETE'])
@jwt_required()
def delete_scan_report(report_id):
    """Delete a scan report (Admin Only)"""
    claims = get_jwt()
    if claims.get('role') != 'admin':
        return jsonify({"error": "Admin access required"}), 403
        
    try:
        report = ProductScanReport.query.get(report_id)
        if not report:
            return jsonify({"error": "Report not found"}), 404
            
        # Delete file
        if os.path.exists(report.file_path):
            os.remove(report.file_path)
            
        db.session.delete(report)
        db.session.commit()
        
        return jsonify({"message": "Scan report deleted successfully"})
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500

@app.route('/api/admin/scan_reports/download/<int:report_id>', methods=['GET'])
@jwt_required()
def download_scan_report(report_id):
    """Download a scan report (Admin Only)"""
    claims = get_jwt()
    if claims.get('role') != 'admin':
        return jsonify({"error": "Admin access required"}), 403
        
    try:
        report = ProductScanReport.query.get(report_id)
        if not report or not report.file_path:
            return jsonify({"error": "Report not found"}), 404
            
        abs_path = os.path.abspath(report.file_path)
        directory = os.path.dirname(abs_path)
        filename = os.path.basename(abs_path)
        
        return send_from_directory(directory, filename)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/verify_vendor/<int:vendor_id>', methods=['POST'])
def verify_vendor(vendor_id):
    """Admin verifies vendor documents"""
    try:
        data = request.get_json()
        vendor = Vendor.query.get(vendor_id)
        
        if not vendor:
            return jsonify({"error": "Vendor not found"}), 404
        
        # 🛡️ SECURITY CHECK: Audit Chain Verification
        integrity_status, integrity_msg = audit_logger.verify_audit_chain(vendor_id)
        
        if integrity_status == "TAMPERED":
            # 🚨 CRITICAL SECURITY EVENT
            # Block verification if logs are compromised
            
            # Log this attempted verification on a compromised chain
            audit_logger.log_action(
                vendor_id=vendor_id,
                action="verification_blocked_integrity_failure",
                details=f"Admin attempted verification but audit chain is broken: {integrity_msg}",
                ip_address=request.remote_addr,
                actor_role="system",
                metadata_info={"risk_decision": "BLOCKED", "reason": "Audit Integrity Failure"}
            )
            
            # Force Risk to CRITICAL
            latest_risk = RiskScore.query.filter_by(vendor_id=vendor_id).order_by(RiskScore.created_at.desc()).first()
            if latest_risk:
                critical_risk = RiskScore(
                    vendor_id=vendor_id,
                    score=1.0, # Max Risk
                    features_used={**latest_risk.features_used, "integrity_failure": True}
                )
                critical_risk.risk_level = "critical"
                db.session.add(critical_risk)
                db.session.commit()
            
            return jsonify({
                "error": "SECURITY ALERT: Audit log integrity failed. Verification blocked.",
                "details": integrity_msg,
                "risk_status": "CRITICAL"
            }), 403

        vendor.document_status = data.get('status', 'verified')  # verified, rejected
        vendor.verification_notes = data.get('notes', '')
        # Use provided admin name or default to "Admin" for demo
        vendor.verified_by = data.get('verified_by', 'Admin')
        vendor.verification_date = datetime.utcnow()
        
        # Update risk score based on verification
        if vendor.document_status == 'verified':
            # Lower risk for verified vendors
            latest_risk = RiskScore.query.filter_by(vendor_id=vendor_id)\
                .order_by(RiskScore.created_at.desc()).first()
            if latest_risk:
                new_score = max(0, latest_risk.score - 0.1)  # Reduce risk by 10%
                risk_entry = RiskScore(
                    vendor_id=vendor_id, 
                    score=new_score, 
                    features_used=latest_risk.features_used
                )
                db.session.add(risk_entry)
        
        db.session.commit()
        
        # Log verification
        audit_logger.log_action(
            vendor_id=vendor_id,
            action="vendor_verification",
            details=f"Vendor verification status: {vendor.document_status}. Notes: {vendor.verification_notes}",
            ip_address=request.remote_addr,
            actor_role="admin",
            metadata_info={"status": vendor.document_status, "verified_by": vendor.verified_by}
        )
        
        return jsonify({
            "message": f"Vendor verification updated to {vendor.document_status}",
            "vendor_id": vendor_id,
            "status": vendor.document_status
        })
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/retrain_model', methods=['POST'])
def retrain_model():
    """Retrain the ML model (admin endpoint)"""
    try:
        from app.ml_model.train_model import train_risk_model
        model, accuracy = train_risk_model()
        
        # Reload the model
        risk_model.load_model()
        
        return jsonify({
            "message": "Model retrained successfully",
            "accuracy": accuracy
        })
    
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# Pakistan Verification API Endpoints
@app.route('/api/verify-pakistan-ntn', methods=['POST'])
def verify_pakistan_ntn():
    """Verify NTN against Pakistan Tax Directory"""
    try:
        data = request.get_json()
        ntn = data.get('ntn')
        business_name = data.get('business_name')
        
        if not ntn:
            return jsonify({"error": "NTN is required"}), 400
        
        result = ntn_engine.verify_ntn(ntn, business_name)
        return jsonify(result), 200
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/verify-business', methods=['POST'])
def verify_business():
    """Verify business against Yellow Pages"""
    try:
        data = request.get_json()
        business_name = data.get('business_name')
        city = data.get('city')
        sector = data.get('sector')
        
        if not business_name:
            return jsonify({"error": "Business name is required"}), 400
        
        result = business_verifier.verify_business(business_name, city=city, sector=sector)
        return jsonify(result), 200
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/calculate-sector-risk', methods=['POST'])
def calculate_sector_risk():
    """Calculate sector-specific risk score"""
    try:
        data = request.get_json()
        sector = data.get('sector')
        employee_count = data.get('employee_count')
        annual_revenue = data.get('annual_revenue')
        
        if not sector:
            return jsonify({"error": "Sector is required"}), 400
        
        result = sector_scorer.get_sector_risk(sector, employee_count=employee_count, annual_revenue=annual_revenue)
        return jsonify(result), 200
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/complete-vendor-verification', methods=['POST'])
def complete_vendor_verification():
    """Complete vendor verification pipeline"""
    try:
        data = request.get_json()
        vendor_data = data.get('vendor_data', data)
        
        # Perform complete verification
        result = pakistan_verification.complete_verification(vendor_data)
        
        # Store verification history if vendor_id provided
        vendor_id = data.get('vendor_id')
        if vendor_id:
            verification_entry = VerificationHistory(
                vendor_id=vendor_id,
                verification_type='Complete',
                result=result,
                confidence_score=result.get('confidence', 0.0)
            )
            db.session.add(verification_entry)
            db.session.commit()
        
        return jsonify(result), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500

@app.route('/api/pakistan-verification-stats', methods=['GET'])
def pakistan_verification_stats():
    """Get verification database statistics"""
    try:
        stats = pakistan_verification.get_verification_statistics()
        return jsonify(stats), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/pakistan-sectors', methods=['GET'])
def pakistan_sectors():
    """Get list of Pakistani sectors"""
    try:
        sectors = pakistan_verification.get_pakistani_sectors()
        return jsonify({"sectors": sectors}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/pakistan-cities', methods=['GET'])
def pakistan_cities():
    """Get list of Pakistani cities"""
    try:
        cities = pakistan_verification.get_pakistani_cities()
        return jsonify({"cities": cities}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/verify/face', methods=['POST'])
def verify_face_endpoint():
    """AI-based Face Verification (Selfie <-> ID)"""
    try:
        if 'selfie_image' not in request.files or 'id_card_image' not in request.files:
            return jsonify({"error": "Both 'selfie_image' and 'id_card_image' are required"}), 400
            
        selfie = request.files['selfie_image']
        id_card = request.files['id_card_image']
        
        result = face_verifier.verify_face(selfie, id_card)
        
        # Add explicit disclaimer
        result['disclaimer'] = "This is an AI-based similarity score, not NADRA verification"
        
        return jsonify(result), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/verify/vendor_face/<int:vendor_id>', methods=['POST'])
def verify_vendor_face(vendor_id):
    """Admin-triggered Face Verification using stored documents"""
    try:
        vendor = Vendor.query.get(vendor_id)
        if not vendor:
            return jsonify({"error": "Vendor not found"}), 404
            
        if not vendor.document_paths:
            return jsonify({"error": "No documents uploaded for this vendor"}), 400
            
        # Find selfie and cnic in document paths
        # Keys might be 'selfie', 'cnic', or similar
        selfie_path = vendor.document_paths.get('selfie')
        cnic_path = vendor.document_paths.get('cnic')
        
        if not selfie_path or not cnic_path:
            return jsonify({"error": "Missing Selfie or CNIC. Please ensure vendor has uploaded both."}), 400
            
        # Verify file existence
        if not os.path.exists(selfie_path) or not os.path.exists(cnic_path):
            return jsonify({"error": "Document files missing from server storage"}), 404
            
        # Run verification
        # FaceVerifier handles file paths directly or file-like objects
        # We pass the paths directly
        result = face_verifier.verify_face(selfie_path, cnic_path)
        
        result['disclaimer'] = "This is an AI-based similarity score, not NADRA verification"
        
        # Log this verification attempt
        audit_logger.log_action(
            vendor_id=vendor_id,
            action="admin_face_verification",
            details=f"Admin ran face verification. Score: {result.get('similarity')}, Risk: {result.get('risk_level')}",
            ip_address=request.remote_addr,
            actor_role="admin",
            metadata_info={"similarity": result.get('similarity'), "risk_level": result.get('risk_level')}
        )
        
        return jsonify(result), 200
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/liveness/head_turn', methods=['POST'])
@jwt_required()
def head_turn_liveness_check():
    try:
        current_user = get_jwt()
        if current_user.get('role') != 'vendor':
            return jsonify({"error": "Unauthorized"}), 403

        data = request.get_json()
        image_b64 = data.get('image')
        required_turn = data.get('required_turn')

        if not image_b64:
            return jsonify({"error": "No image data"}), 400

        import base64
        import io

        if "base64," in image_b64:
            image_b64 = image_b64.split("base64,")[1]

        try:
            image_bytes = base64.b64decode(image_b64)
            image_file = io.BytesIO(image_bytes)
        except Exception:
            return jsonify({"error": "Invalid image format"}), 400

        head_turn = face_verifier.estimate_head_turn(image_file)
        passed = True
        required = None

        if required_turn is not None:
            required = str(required_turn).lower().strip()
            if required not in {"left", "right", "center"}:
                return jsonify({"error": "Invalid required_turn. Use left, right, or center."}), 400
            passed = bool(head_turn and head_turn.get("yaw_label") == required)

        return jsonify({
            "passed": passed,
            "required_turn": required,
            "head_turn": head_turn
        }), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/capture-live-selfie', methods=['POST'])
@jwt_required()
def capture_live_selfie():
    """Capture live selfie, generate embedding, and verify identity"""
    try:
        current_user = get_jwt()
        vendor_id = current_user.get('id')
        role = current_user.get('role')
        
        if role != 'vendor':
            return jsonify({"error": "Unauthorized"}), 403
            
        data = request.get_json()
        image_b64 = data.get('image')
        required_turn = data.get('required_turn')
        
        if not image_b64:
             return jsonify({"error": "No image data"}), 400
             
        # Decode base64
        import base64
        import io
        from app.models import VendorFaceEmbedding
        
        if "base64," in image_b64:
            image_b64 = image_b64.split("base64,")[1]
        
        try:
            image_bytes = base64.b64decode(image_b64)
            image_file = io.BytesIO(image_bytes)
        except Exception:
            return jsonify({"error": "Invalid image format"}), 400

        head_turn = face_verifier.estimate_head_turn(image_file)
        if required_turn is not None:
            required_turn = str(required_turn).lower().strip()
            if required_turn not in {"left", "right", "center"}:
                return jsonify({"error": "Invalid required_turn. Use left, right, or center.", "liveness_check": "FAILED"}), 400
            if not head_turn or head_turn.get("yaw_label") != required_turn:
                return jsonify({"error": f"Head turn check failed. Please turn your head {required_turn}.", "liveness_check": "FAILED"}), 400

        try:
            image_file.seek(0)
        except Exception:
            pass
        
        # 1. Generate Embedding (Liveness checked implicitly by face detection count in get_embedding)
        embedding_tensor, face_crop = face_verifier.get_embedding(image_file, is_cnic=False)
        
        if embedding_tensor is None:
            return jsonify({
                "error": "Face detection failed. Ensure only one face is visible and well-lit.",
                "liveness_check": "FAILED"
            }), 400
            
        # Convert embedding to list for JSON storage
        embedding_list = embedding_tensor.squeeze().tolist()
        
        # Store in DB
        face_entry = VendorFaceEmbedding(
            vendor_id=vendor_id,
            embedding=embedding_list,
            capture_type='live_selfie',
            device_info=request.headers.get('User-Agent')
        )
        db.session.add(face_entry)
        db.session.commit()
        
        # 2. Verification Logic (Compare with Stored CNIC/Selfie)
        vendor = Vendor.query.get(vendor_id)
        verification_results = {}
        face_risk_modifier = 0.0 # Will adjust risk score
        
        # Check against Stored Selfie
        stored_selfie_path = vendor.document_paths.get('selfie') if vendor.document_paths else None
        if stored_selfie_path and os.path.exists(stored_selfie_path):
             feat_stored, _ = face_verifier.get_embedding(stored_selfie_path, is_cnic=False)
             if feat_stored is not None:
                  import torch
                  sim = torch.cosine_similarity(embedding_tensor, feat_stored).item()
                  match = sim >= 0.40
                  verification_results['stored_selfie_match'] = {
                      'similarity': round(sim, 4),
                      'match': match
                  }
                  
                  if match:
                      if sim > 0.7:
                          face_risk_modifier -= 0.1 # High confidence match reduces risk
                      else:
                          face_risk_modifier -= 0.05 # Match reduces risk
                  else:
                      face_risk_modifier += 0.2 # Mismatch increases risk significantly

        # Check against CNIC
        stored_cnic_path = vendor.document_paths.get('cnic') if vendor.document_paths else None
        if stored_cnic_path and os.path.exists(stored_cnic_path):
             feat_cnic, _ = face_verifier.get_embedding(stored_cnic_path, is_cnic=True)
             if feat_cnic is not None:
                 import torch
                 sim = torch.cosine_similarity(embedding_tensor, feat_cnic).item()
                 match = sim >= 0.40
                 verification_results['cnic_match'] = {
                     'similarity': round(sim, 4),
                     'match': match
                 }
                 
                 if match:
                      if sim > 0.6: # CNIC matches are usually harder
                          face_risk_modifier -= 0.1
                      else:
                          face_risk_modifier -= 0.05
                 else:
                      face_risk_modifier += 0.15 # Mismatch with ID card
        
        # Update Vendor Risk Score if verification happened
        if verification_results:
            latest_risk = RiskScore.query.filter_by(vendor_id=vendor_id).order_by(RiskScore.created_at.desc()).first()
            if latest_risk:
                current_score = latest_risk.score
                new_score = max(0.0, min(1.0, current_score + face_risk_modifier))
                
                # Only save if score changed
                if abs(new_score - current_score) > 0.01:
                    features = latest_risk.features_used.copy() if latest_risk.features_used else {}
                    features['face_verification_modifier'] = face_risk_modifier
                    
                    risk_entry = RiskScore(
                        vendor_id=vendor_id, 
                        score=new_score, 
                        features_used=features
                    )
                    db.session.add(risk_entry)
                    db.session.commit()
                    
                    verification_results['risk_update'] = {
                        'old_score': round(current_score, 3),
                        'new_score': round(new_score, 3)
                    }

        # Audit Log
        audit_logger.log_action(
            vendor_id=vendor_id,
            action="live_selfie_captured",
            details=f"Live selfie captured. Matches: {verification_results}",
            ip_address=request.remote_addr,
            actor_role="vendor",
            metadata_info=verification_results
        )
        
        return jsonify({
            "message": "Live selfie captured and verified",
            "liveness_check": "PASSED (Passive)",
            "head_turn": head_turn,
            "verification": verification_results
        }), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 500

# ----------------- OPERATIONAL ROUTES -----------------

@app.route('/api/vendor/invoices', methods=['GET'])
@jwt_required()
def get_vendor_invoices():
    current_user = get_jwt()
    vendor_id = current_user.get('id')
    if current_user.get('role') != 'vendor':
        return jsonify({"error": "Unauthorized"}), 403

    invoices = Invoice.query.filter_by(vendor_id=vendor_id).all()
    
    # Auto-generate dummy invoices for demo if empty
    if not invoices:
        dummy_invoices = [
            Invoice(vendor_id=vendor_id, order_id="ORD-2024-001", amount=50000.0, status="Paid", due_date=datetime.utcnow()),
            Invoice(vendor_id=vendor_id, order_id="ORD-2024-002", amount=12500.0, status="Pending", due_date=datetime.utcnow() + timedelta(days=5)),
            Invoice(vendor_id=vendor_id, order_id="ORD-2024-003", amount=7500.0, status="Approved", due_date=datetime.utcnow() + timedelta(days=1))
        ]
        for inv in dummy_invoices:
            db.session.add(inv)
        db.session.commit()
        invoices = Invoice.query.filter_by(vendor_id=vendor_id).all()

    audit_logger.log_action(vendor_id=vendor_id, action="view_invoices", details="Viewed invoices tab", ip_address=request.remote_addr, actor_role="vendor")
    
    return jsonify([{
        "id": i.id,
        "order_id": i.order_id,
        "amount": i.amount,
        "status": i.status,
        "due_date": i.due_date.strftime("%Y-%m-%d")
    } for i in invoices]), 200

@app.route('/api/vendor/deliverables', methods=['GET'])
@jwt_required()
def get_vendor_deliverables():
    current_user = get_jwt()
    vendor_id = current_user.get('id')
    if current_user.get('role') != 'vendor':
        return jsonify({"error": "Unauthorized"}), 403

    deliverables = Deliverable.query.filter_by(vendor_id=vendor_id).order_by(Deliverable.submission_date.desc()).all()

    return jsonify([{
        "id": d.id,
        "title": d.title,
        "order_id": d.order_id,
        "product_name": d.product_name,
        "product_description": d.product_description,
        "quantity": d.quantity,
        "general_info": d.general_info,
        "submission_date": d.submission_date.strftime("%Y-%m-%d"),
        "status": d.status,
        "file_path": d.file_path,
        "picture_path": d.picture_path
    } for d in deliverables]), 200

@app.route('/api/vendor/deliverables/<int:deliverable_id>', methods=['PUT', 'DELETE'])
@jwt_required()
def vendor_manage_deliverable(deliverable_id):
    current_user = get_jwt()
    vendor_id = current_user.get('id')
    if current_user.get('role') != 'vendor':
        return jsonify({"error": "Unauthorized"}), 403

    d = Deliverable.query.filter_by(id=deliverable_id, vendor_id=vendor_id).first()
    if not d:
        return jsonify({"error": "Deliverable not found"}), 404

    if request.method == 'DELETE':
        for path in [d.file_path, d.picture_path]:
            if not path:
                continue
            filename = os.path.basename(path)
            safe_path = os.path.join(app.config['UPLOAD_FOLDER'], filename)
            try:
                if os.path.exists(safe_path):
                    os.remove(safe_path)
            except Exception:
                pass

        db.session.delete(d)
        db.session.commit()
        audit_logger.log_action(vendor_id=vendor_id, action="delete_deliverable", details=f"Deleted deliverable: {deliverable_id}", ip_address=request.remote_addr, actor_role="vendor")
        return jsonify({"message": "Deliverable deleted"}), 200

    title = request.form.get('title')
    order_id = request.form.get('order_id')
    general_info = request.form.get('general_info')

    if title is not None:
        d.title = title
    if order_id is not None:
        d.order_id = order_id
    if general_info is not None:
        if str(general_info).strip() == "":
            return jsonify({"error": "General info is required"}), 400
        d.general_info = general_info

    new_file = request.files.get('file')
    if new_file and new_file.filename:
        filename = secure_filename(f"DELIVERABLE_{vendor_id}_{int(datetime.utcnow().timestamp())}_{new_file.filename}")
        file_path = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        new_file.save(file_path)
        d.file_path = file_path

    new_picture = request.files.get('picture')
    if new_picture and new_picture.filename:
        ext = new_picture.filename.rsplit('.', 1)[1].lower() if '.' in new_picture.filename else ""
        if ext not in {'png', 'jpg', 'jpeg'}:
            return jsonify({'error': 'Picture must be png, jpg, or jpeg'}), 400
        pic_filename = secure_filename(f"DELIVERABLE_PIC_{vendor_id}_{int(datetime.utcnow().timestamp())}_{new_picture.filename}")
        picture_path = os.path.join(app.config['UPLOAD_FOLDER'], pic_filename)
        new_picture.save(picture_path)
        d.picture_path = picture_path

    db.session.commit()
    audit_logger.log_action(vendor_id=vendor_id, action="update_deliverable", details=f"Updated deliverable: {deliverable_id}", ip_address=request.remote_addr, actor_role="vendor")
    return jsonify({"message": "Deliverable updated"}), 200

@app.route('/api/vendor/deliverables/<int:deliverable_id>/download/<string:kind>', methods=['GET'])
@jwt_required()
def download_vendor_deliverable_asset(deliverable_id, kind):
    current_user = get_jwt()
    vendor_id = current_user.get('id')
    if current_user.get('role') != 'vendor':
        return jsonify({"error": "Unauthorized"}), 403

    d = Deliverable.query.filter_by(id=deliverable_id, vendor_id=vendor_id).first()
    if not d:
        return jsonify({"error": "Deliverable not found"}), 404

    if kind == "file":
        path = d.file_path
    elif kind == "picture":
        path = d.picture_path
    else:
        return jsonify({"error": "Invalid asset type"}), 400

    if not path:
        return jsonify({"error": "No file available"}), 404

    filename = os.path.basename(path)
    return send_from_directory(app.config['UPLOAD_FOLDER'], filename, as_attachment=False)

@app.route('/api/admin/deliverables', methods=['GET'])
@jwt_required()
def admin_get_deliverables():
    current_user = get_jwt()
    if current_user.get('role') != 'admin':
        return jsonify({"error": "Unauthorized"}), 403

    deliverables = Deliverable.query.order_by(Deliverable.submission_date.desc()).all()
    result = []
    for d in deliverables:
        vendor = Vendor.query.get(d.vendor_id)
        result.append({
            "id": d.id,
            "vendor_id": d.vendor_id,
            "vendor_name": vendor.name if vendor else "Unknown",
            "title": d.title,
            "order_id": d.order_id,
            "general_info": d.general_info,
            "status": d.status,
            "submission_date": d.submission_date.strftime("%Y-%m-%d") if d.submission_date else None,
            "file_path": d.file_path,
            "picture_path": d.picture_path
        })

    return jsonify(result), 200

@app.route('/api/admin/vendors/<int:vendor_id>/risk-history', methods=['GET'])
@jwt_required()
def admin_get_vendor_risk_history(vendor_id):
    current_user = get_jwt()
    if current_user.get('role') != 'admin':
        return jsonify({"error": "Unauthorized"}), 403

    view = request.args.get('view', 'daily').lower()
    if view not in {'daily', 'weekly'}:
        return jsonify({"error": "Invalid view. Use 'daily' or 'weekly'."}), 400

    # DUMMY DATA FOR DEMO PURPOSES (Vendor 10)
    if vendor_id == 10:
        import datetime
        base = datetime.datetime.now()
        dummy_points = []
        dummy_scores = [0.75, 0.72, 0.80, 0.65, 0.60, 0.58, 0.55, 0.52, 0.50, 0.49]
        for i in range(len(dummy_scores)):
            d = base - datetime.timedelta(days=(len(dummy_scores) - 1 - i))
            dummy_points.append({
                "t": d.date().isoformat(),
                "risk_score": dummy_scores[i]
            })
        return jsonify({
            "vendor_id": vendor_id,
            "view": view,
            "points": dummy_points
        }), 200

    if view == 'weekly':
        bucket = func.date_trunc('week', VendorRiskHistory.created_at).label('bucket')
    else:
        bucket = func.date(VendorRiskHistory.created_at).label('bucket')

    rows = db.session.query(
        bucket,
        func.avg(VendorRiskHistory.risk_score).label('avg_score')
    ).filter(
        VendorRiskHistory.vendor_id == str(vendor_id)
    ).group_by(
        bucket
    ).order_by(
        bucket.asc()
    ).all()

    points = []
    for b, avg_score in rows:
        if hasattr(b, 'isoformat'):
            t = b.isoformat()
        else:
            t = str(b)
        points.append({"t": t, "risk_score": float(avg_score) if avg_score is not None else None})

    return jsonify({
        "vendor_id": vendor_id,
        "view": view,
        "points": points
    }), 200

@app.route('/api/admin/deliverables/<int:deliverable_id>', methods=['PUT', 'DELETE'])
@jwt_required()
def admin_update_deliverable(deliverable_id):
    current_user = get_jwt()
    if current_user.get('role') != 'admin':
        return jsonify({"error": "Unauthorized"}), 403

    d = Deliverable.query.get(deliverable_id)
    if not d:
        return jsonify({"error": "Deliverable not found"}), 404

    if request.method == 'DELETE':
        for path in [d.file_path, d.picture_path]:
            if not path:
                continue
            filename = os.path.basename(path)
            safe_path = os.path.join(app.config['UPLOAD_FOLDER'], filename)
            try:
                if os.path.exists(safe_path):
                    os.remove(safe_path)
            except Exception:
                pass

        db.session.delete(d)
        db.session.commit()
        return jsonify({"message": "Deliverable deleted"}), 200

    title = request.form.get('title')
    order_id = request.form.get('order_id')
    general_info = request.form.get('general_info')
    status = request.form.get('status')

    if title is not None:
        d.title = title
    if order_id is not None:
        d.order_id = order_id
    if general_info is not None:
        d.general_info = general_info
    if status is not None:
        d.status = status

    new_file = request.files.get('file')
    if new_file and new_file.filename:
        filename = secure_filename(f"DELIVERABLE_{d.vendor_id}_{int(datetime.utcnow().timestamp())}_{new_file.filename}")
        file_path = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        new_file.save(file_path)
        d.file_path = file_path

    new_picture = request.files.get('picture')
    if new_picture and new_picture.filename:
        ext = new_picture.filename.rsplit('.', 1)[1].lower() if '.' in new_picture.filename else ""
        if ext not in {'png', 'jpg', 'jpeg'}:
            return jsonify({'error': 'Picture must be png, jpg, or jpeg'}), 400
        pic_filename = secure_filename(f"DELIVERABLE_PIC_{d.vendor_id}_{int(datetime.utcnow().timestamp())}_{new_picture.filename}")
        picture_path = os.path.join(app.config['UPLOAD_FOLDER'], pic_filename)
        new_picture.save(picture_path)
        d.picture_path = picture_path

    db.session.commit()
    return jsonify({"message": "Deliverable updated"}), 200

@app.route('/api/admin/deliverables/<int:deliverable_id>/download/<string:kind>', methods=['GET'])
@jwt_required()
def admin_download_deliverable_asset(deliverable_id, kind):
    current_user = get_jwt()
    if current_user.get('role') != 'admin':
        return jsonify({"error": "Unauthorized"}), 403

    d = Deliverable.query.get(deliverable_id)
    if not d:
        return jsonify({"error": "Deliverable not found"}), 404

    if kind == "file":
        path = d.file_path
    elif kind == "picture":
        path = d.picture_path
    else:
        return jsonify({"error": "Invalid asset type"}), 400

    if not path:
        return jsonify({"error": "No file available"}), 404

    filename = os.path.basename(path)
    return send_from_directory(app.config['UPLOAD_FOLDER'], filename, as_attachment=False)

@app.route('/api/vendor/deliverables/upload', methods=['POST'])
@jwt_required()
def upload_vendor_deliverable():
    current_user = get_jwt()
    vendor_id = current_user.get('id')
    
    title = request.form.get('title', 'Untitled Deliverable')
    order_id = request.form.get('order_id', 'N/A')
    product_name = request.form.get('product_name')
    product_description = request.form.get('product_description')
    general_info = request.form.get('general_info')
    quantity_raw = request.form.get('quantity')
    quantity = None
    if quantity_raw is not None and str(quantity_raw).strip() != "":
        try:
            quantity = int(quantity_raw)
        except ValueError:
            return jsonify({'error': 'Quantity must be a number'}), 400

    if not general_info or str(general_info).strip() == "":
        return jsonify({'error': 'General info is required'}), 400

    file = request.files.get('file')
    picture = request.files.get('picture')
    
    file_path = None
    if file and file.filename:
        filename = secure_filename(f"DELIVERABLE_{vendor_id}_{int(datetime.utcnow().timestamp())}_{file.filename}")
        file_path = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        file.save(file_path)

    picture_path = None
    if picture and picture.filename:
        ext = picture.filename.rsplit('.', 1)[1].lower() if '.' in picture.filename else ""
        if ext not in {'png', 'jpg', 'jpeg'}:
            return jsonify({'error': 'Picture must be png, jpg, or jpeg'}), 400
        pic_filename = secure_filename(f"DELIVERABLE_PIC_{vendor_id}_{int(datetime.utcnow().timestamp())}_{picture.filename}")
        picture_path = os.path.join(app.config['UPLOAD_FOLDER'], pic_filename)
        picture.save(picture_path)

    new_del = Deliverable(
        vendor_id=vendor_id,
        title=title,
        order_id=order_id,
        product_name=product_name,
        product_description=product_description,
        quantity=quantity,
        general_info=general_info,
        file_path=file_path,
        picture_path=picture_path,
        status="Submitted"
    )
    db.session.add(new_del)
    db.session.commit()

    audit_logger.log_action(vendor_id=vendor_id, action="upload_deliverable", details=f"Uploaded: {title}", ip_address=request.remote_addr, actor_role="vendor")

    return jsonify({'message': 'Deliverable uploaded successfully'}), 200

@app.route('/api/vendor/notifications', methods=['GET'])
@jwt_required()
def get_vendor_notifications():
    current_user = get_jwt()
    vendor_id = current_user.get('id')
    
    notifs = Notification.query.filter_by(vendor_id=vendor_id).order_by(Notification.timestamp.desc()).all()
    
    # Dummy data
    if not notifs:
        dummy = [
            Notification(vendor_id=vendor_id, type="Success", message="Verification Approved for Phase 1", severity="low"),
            Notification(vendor_id=vendor_id, type="Alert", message="Risk Score increased due to recent access pattern", severity="medium"),
            Notification(vendor_id=vendor_id, type="Warning", message="Document 'Tax Certificate' expiring soon", severity="medium")
        ]
        for n in dummy:
            db.session.add(n)
        db.session.commit()
        notifs = Notification.query.filter_by(vendor_id=vendor_id).order_by(Notification.timestamp.desc()).all()
        
    return jsonify([{
        "id": n.id,
        "type": n.type,
        "message": n.message,
        "severity": n.severity,
        "timestamp": n.timestamp.strftime("%Y-%m-%d %H:%M")
    } for n in notifs]), 200

@app.route('/api/vendor/support', methods=['GET', 'POST'])
@jwt_required()
def vendor_support():
    current_user = get_jwt()
    vendor_id = current_user.get('id')
    
    if request.method == 'POST':
        data = request.get_json()
        ticket = SupportTicket(
            vendor_id=vendor_id,
            issue_type=data.get('issue_type'),
            message=data.get('message')
        )
        db.session.add(ticket)
        db.session.commit()
        
        audit_logger.log_action(vendor_id=vendor_id, action="submit_ticket", details=f"Ticket: {ticket.issue_type}", ip_address=request.remote_addr, actor_role="vendor")
        return jsonify({"message": "Support ticket submitted"}), 201
        
    else:
        tickets = SupportTicket.query.filter_by(vendor_id=vendor_id).order_by(SupportTicket.timestamp.desc()).all()
        return jsonify([{
            "id": t.id,
            "issue_type": t.issue_type,
            "message": t.message,
            "status": t.status,
            "timestamp": t.timestamp.strftime("%Y-%m-%d")
        } for t in tickets]), 200

@app.route('/api/admin/support_tickets', methods=['GET'])
def get_all_support_tickets():
    """Get all support tickets for admin"""
    try:
        tickets = SupportTicket.query.order_by(SupportTicket.timestamp.desc()).all()
        result = []
        for t in tickets:
            vendor = Vendor.query.get(t.vendor_id)
            result.append({
                "id": t.id,
                "vendor_name": vendor.name if vendor else "Unknown",
                "vendor_id": t.vendor_id,
                "issue_type": t.issue_type,
                "message": t.message,
                "status": t.status,
                "timestamp": t.timestamp.strftime("%Y-%m-%d %H:%M")
            })
        return jsonify(result), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/admin/support_tickets/<int:ticket_id>/resolve', methods=['POST'])
def resolve_support_ticket(ticket_id):
    """Resolve a support ticket"""
    try:
        ticket = SupportTicket.query.get(ticket_id)
        if not ticket:
            return jsonify({"error": "Ticket not found"}), 404
            
        data = request.get_json()
        status = data.get('status', 'Resolved')
        
        ticket.status = status
        db.session.commit()
        return jsonify({"message": f"Ticket marked as {status}"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    # Train model if not exists
    try:
        risk_model.load_model()
    except:
        print("Training model for first time...")
        from app.ml_model.train_model import train_risk_model
        train_risk_model()
        risk_model.load_model()
    
    app.run(debug=True, host='0.0.0.0', port=5000)
