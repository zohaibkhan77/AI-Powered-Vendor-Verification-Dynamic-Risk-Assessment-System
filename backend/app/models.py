from flask_sqlalchemy import SQLAlchemy
from datetime import datetime
import hashlib
from sqlalchemy import event

db = SQLAlchemy()

class Vendor(db.Model):
    __tablename__ = 'vendors'
    
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False, unique=True)
    email = db.Column(db.String(100), nullable=False)
    company = db.Column(db.String(100))
    category = db.Column(db.String(50))  # logistics, IT, healthcare, etc.
    country = db.Column(db.String(50))
    kyc_status = db.Column(db.Boolean, default=False)
    registration_date = db.Column(db.DateTime, default=datetime.utcnow)
    certifications = db.Column(db.JSON)  # Store as JSON: {"ISO": "2024-12-31", "GDPR": "2024-10-15"}
    
    # Risk assessment features
    years_in_business = db.Column(db.Integer)
    employee_count = db.Column(db.Integer)
    annual_revenue = db.Column(db.Float)
    previous_breaches = db.Column(db.Integer, default=0)
    
    # Document verification fields
    document_status = db.Column(db.String(20), default='pending')  # pending, verified, rejected
    document_paths = db.Column(db.JSON)  # Store as: {"certificate": "path1", "license": "path2"}
    verification_notes = db.Column(db.Text)
    verified_by = db.Column(db.String(100))
    verification_date = db.Column(db.DateTime)
    
    # Pakistan-specific fields
    vendor_ntn = db.Column(db.String(20))  # NTN number
    city = db.Column(db.String(100))  # Pakistani city
    pakistan_verification_result = db.Column(db.JSON)  # Complete verification result
    
    # Authentication
    password_hash = db.Column(db.String(256))
    role = db.Column(db.String(20), default='vendor')
    failed_login_attempts = db.Column(db.Integer, default=0)
    locked_until = db.Column(db.DateTime)
    
    # Access Control Overrides
    access_overrides = db.Column(db.JSON)  # {"action_name": "allow" | "deny"}
    sector_risk_score = db.Column(db.Float)  # Sector-specific risk score
    risk_trend_status = db.Column(db.String(30), default='Normal')
    
    # Relationships
    risk_scores = db.relationship('RiskScore', backref='vendor', lazy=True)
    logs = db.relationship('LogEntry', backref='vendor', lazy=True)
    verification_history = db.relationship('VerificationHistory', backref='vendor', lazy=True)
    face_embeddings = db.relationship('VendorFaceEmbedding', backref='vendor', lazy=True)
    invoices = db.relationship('Invoice', backref='vendor', lazy=True)
    deliverables = db.relationship('Deliverable', backref='vendor', lazy=True)
    notifications = db.relationship('Notification', backref='vendor', lazy=True)
    support_tickets = db.relationship('SupportTicket', backref='vendor', lazy=True)

class VendorFaceEmbedding(db.Model):
    __tablename__ = 'vendor_face_embeddings'
    
    id = db.Column(db.Integer, primary_key=True)
    vendor_id = db.Column(db.Integer, db.ForeignKey('vendors.id'), nullable=False)
    embedding = db.Column(db.JSON, nullable=False)  # Store 512-d vector as list
    capture_type = db.Column(db.String(50))  # live_selfie, registration_selfie, cnic_face
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)
    device_info = db.Column(db.String(255))
    
    def __repr__(self):
        return f'<FaceEmbedding {self.capture_type} for Vendor {self.vendor_id}>'

class Admin(db.Model):
    __tablename__ = 'admins'
    
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(100), unique=True, nullable=False)
    password_hash = db.Column(db.String(256), nullable=False)
    role = db.Column(db.String(20), default='admin')
    failed_login_attempts = db.Column(db.Integer, default=0)
    locked_until = db.Column(db.DateTime)
    
    def __repr__(self):
        return f'<Admin {self.username}>'

class RiskScore(db.Model):
    __tablename__ = 'risk_scores'
    
    id = db.Column(db.Integer, primary_key=True)
    vendor_id = db.Column(db.Integer, db.ForeignKey('vendors.id'), nullable=False)
    score = db.Column(db.Float, nullable=False)  # 0.0 to 1.0
    risk_level = db.Column(db.String(20))  # low, medium, high, critical
    features_used = db.Column(db.JSON)  # Features used for prediction
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    def __init__(self, vendor_id, score, features_used):
        self.vendor_id = vendor_id
        self.score = score
        self.features_used = features_used
        self.risk_level = self._calculate_risk_level(score)
    
    def _calculate_risk_level(self, score):
        if score <= 0.3:
            return "low"
        elif score <= 0.6:
            return "medium"
        elif score <= 0.8:
            return "high"
        else:
            return "critical"

class VendorRiskHistory(db.Model):
    __tablename__ = 'vendor_risk_history'
    
    id = db.Column(db.Integer, primary_key=True)
    vendor_id = db.Column(db.String(50), nullable=False)
    risk_score = db.Column(db.Float, nullable=False)
    risk_level = db.Column(db.String(20))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

class RiskDriftAlert(db.Model):
    __tablename__ = 'risk_drift_alerts'
    
    id = db.Column(db.Integer, primary_key=True)
    vendor_id = db.Column(db.String(50), nullable=False)
    alert_type = db.Column(db.String(50), nullable=False)
    message = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    resolved = db.Column(db.Boolean, default=False)

@event.listens_for(RiskScore, "after_insert")
def _record_vendor_risk_history(mapper, connection, target):
    connection.execute(
        VendorRiskHistory.__table__.insert().values(
            vendor_id=str(target.vendor_id),
            risk_score=float(target.score),
            risk_level=target.risk_level,
            created_at=target.created_at or datetime.utcnow()
        )
    )

class LogEntry(db.Model):
    __tablename__ = 'log_entries'
    
    id = db.Column(db.Integer, primary_key=True)
    vendor_id = db.Column(db.Integer, db.ForeignKey('vendors.id'), nullable=True) # Allow NULL for system logs
    action = db.Column(db.String(100), nullable=False)  # register, access, update, etc.
    details = db.Column(db.Text)
    ip_address = db.Column(db.String(45))
    user_agent = db.Column(db.Text)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)
    previous_hash = db.Column(db.String(64))  # SHA-256 of previous log
    current_hash = db.Column(db.String(64), nullable=False)  # SHA-256 of current log
    actor_role = db.Column(db.String(20), default='system')  # admin, system, vendor
    metadata_info = db.Column(db.JSON)  # Store AI score, reasons, etc.
    
    # New Audit Features
    geo_location = db.Column(db.String(100), default="Unknown")
    request_count = db.Column(db.Integer, default=1) # Global request count
    
    # Resource Tracking
    resource_name = db.Column(db.String(100)) # e.g. "invoice_123"
    resource_access_count = db.Column(db.Integer, default=0) # Access count for specific resource
    
    def calculate_hash(self):
        # Hash Chain: timestamp + vendor_id + action + details + ip + previous_hash + actor_role + geo + count + resource + res_count
        # Ensure strict string conversion for consistency
        # Use isoformat() for timestamp to ensure identical string representation
        ts_str = self.timestamp.isoformat() if self.timestamp else ""
        geo = self.geo_location or "Unknown"
        req = str(self.request_count if self.request_count is not None else 1)
        res_name = self.resource_name or ""
        res_count = str(self.resource_access_count if self.resource_access_count is not None else 0)
        
        log_data = f"{ts_str}{self.vendor_id}{self.action}{self.details}{self.ip_address}{self.previous_hash}{self.actor_role}{geo}{req}{res_name}{res_count}"
        return hashlib.sha256(log_data.encode()).hexdigest()

class VerificationHistory(db.Model):
    __tablename__ = 'verification_history'
    
    id = db.Column(db.Integer, primary_key=True)
    vendor_id = db.Column(db.Integer, db.ForeignKey('vendors.id'), nullable=False)
    verification_type = db.Column(db.String(50))  # NTN, Business, Sector, Complete
    result = db.Column(db.JSON)  # Store complete verification result
    confidence_score = db.Column(db.Float)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)
    
    def __repr__(self):
        return f'<VerificationHistory {self.verification_type} for vendor {self.vendor_id}>'

class Invoice(db.Model):
    __tablename__ = 'invoices'
    id = db.Column(db.Integer, primary_key=True)
    vendor_id = db.Column(db.Integer, db.ForeignKey('vendors.id'), nullable=False)
    order_id = db.Column(db.String(50))
    amount = db.Column(db.Float)
    status = db.Column(db.String(20)) # Pending, Approved, Paid, Rejected
    due_date = db.Column(db.DateTime)

class Deliverable(db.Model):
    __tablename__ = 'deliverables'
    id = db.Column(db.Integer, primary_key=True)
    vendor_id = db.Column(db.Integer, db.ForeignKey('vendors.id'), nullable=False)
    title = db.Column(db.String(100))
    order_id = db.Column(db.String(50))
    product_name = db.Column(db.String(120))
    product_description = db.Column(db.Text)
    quantity = db.Column(db.Integer)
    general_info = db.Column(db.Text)
    submission_date = db.Column(db.DateTime, default=datetime.utcnow)
    status = db.Column(db.String(20), default='Submitted') # Submitted, Approved, Revision Required
    file_path = db.Column(db.String(255))
    picture_path = db.Column(db.String(255))

class Notification(db.Model):
    __tablename__ = 'notifications'
    id = db.Column(db.Integer, primary_key=True)
    vendor_id = db.Column(db.Integer, db.ForeignKey('vendors.id'), nullable=False)
    type = db.Column(db.String(50)) # Alert, Info, Success, Warning
    message = db.Column(db.Text)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)
    severity = db.Column(db.String(20)) # high, medium, low
    read = db.Column(db.Boolean, default=False)

class SupportTicket(db.Model):
    __tablename__ = 'support_tickets'
    id = db.Column(db.Integer, primary_key=True)
    vendor_id = db.Column(db.Integer, db.ForeignKey('vendors.id'), nullable=False)
    issue_type = db.Column(db.String(50))
    message = db.Column(db.Text)
    status = db.Column(db.String(20), default='Open')
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)
    admin_reply = db.Column(db.Text)

class ProductScanReport(db.Model):
    __tablename__ = 'product_scan_reports'
    
    id = db.Column(db.Integer, primary_key=True)
    vendor_id = db.Column(db.String(50), nullable=False)
    product_id = db.Column(db.String(50), nullable=False)
    report_name = db.Column(db.String(255), nullable=False)
    extracted_risk_score = db.Column(db.Float)
    uploaded_by = db.Column(db.String(50))
    file_path = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def __repr__(self):
        return f'<ProductScanReport {self.report_name} for Vendor {self.vendor_id}>'
