from datetime import datetime

from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, PageBreak, ListFlowable, ListItem


def _p(text, style):
    return Paragraph(text.replace("\n", "<br/>"), style)


def build_pdf(output_path):
    styles = getSampleStyleSheet()
    title = ParagraphStyle("TitleAVRAS", parent=styles["Title"], fontSize=20, leading=24, spaceAfter=16)
    h1 = ParagraphStyle("H1AVRAS", parent=styles["Heading1"], spaceBefore=12, spaceAfter=8)
    h2 = ParagraphStyle("H2AVRAS", parent=styles["Heading2"], spaceBefore=10, spaceAfter=6)
    body = ParagraphStyle("BodyAVRAS", parent=styles["BodyText"], fontSize=10.5, leading=14)
    small = ParagraphStyle("SmallAVRAS", parent=styles["BodyText"], fontSize=9.5, leading=13, textColor="#444444")

    doc = SimpleDocTemplate(
        output_path,
        pagesize=A4,
        rightMargin=0.8 * inch,
        leftMargin=0.8 * inch,
        topMargin=0.8 * inch,
        bottomMargin=0.8 * inch,
        title="AVRAS Full System Report",
        author="AVRAS Project",
    )

    story = []
    story.append(_p("AVRAS — AI‑Powered Vendor Verification & Risk Assessment System", title))
    story.append(_p(f"Full Working Modules Report (Generated: {datetime.now().strftime('%Y-%m-%d %H:%M')})", small))
    story.append(Spacer(1, 14))

    story.append(_p("1. Executive Summary", h1))
    story.append(
        _p(
            "AVRAS is a full‑stack system that automates vendor onboarding verification and continuous vendor risk scoring. "
            "It combines (1) identity/document checks, (2) Pakistan‑specific business verification (NTN, Yellow Pages, sector risk), "
            "(3) an ML‑assisted risk engine, (4) dynamic/context risk adjustment, (5) context‑based access control (CBAC), and "
            "(6) tamper‑evident audit logging (hash‑chained) for accountability. "
            "Admin users manage vendors, deliverables, scan/security reports, and risk dashboards; vendors upload documents, deliverables, and interact with services under CBAC policy.",
            body,
        )
    )

    story.append(_p("2. System Architecture (High Level)", h1))
    story.append(
        _p(
            "Frontend: React application for Admin and Vendor portals.<br/>"
            "Backend: Flask REST API with JWT authentication and role claims.<br/>"
            "Database: PostgreSQL (via SQLAlchemy ORM).<br/>"
            "AI/ML: Face recognition (ArcFace embeddings) + ML risk model (Random Forest classifier) + rule‑based verification/risk modules.<br/>"
            "Security: CBAC policy engine + tamper‑evident logs (SHA‑256 hash chain).",
            body,
        )
    )

    story.append(_p("3. Frontend Modules (React)", h1))
    story.append(_p("3.1 Authentication & Role Routing", h2))
    story.append(
        _p(
            "Login performs unified authentication against the backend and stores JWT token + role in browser storage. "
            "Based on role (admin/vendor), the UI routes the user to Admin portal or Vendor portal. "
            "Forgot password flow requests a reset code and allows resetting the vendor password (demo code).",
            body,
        )
    )
    story.append(_p("3.2 Vendor Portal", h2))
    vendor_items = [
        "Vendor Dashboard: shows profile/risk/notifications entry points.",
        "Vendor Registration: collects vendor business details and optional document upload.",
        "Vendor Documents: uploads CNIC/selfie/license/tax docs; selfie capture is camera‑based.",
        "Live Selfie Capture / Face Verification UI: captures live image and calls backend for verification.",
        "Vendor Deliverables: upload and manage deliverables for purchase/orders.",
        "Vendor Invoices: view invoice list (demo generation supported).",
        "Vendor Notifications, Logs, Support: operational modules for system communication and support tickets.",
    ]
    story.append(
        ListFlowable([ListItem(_p(i, body), leftIndent=14) for i in vendor_items], bulletType="bullet", leftIndent=18)
    )

    story.append(_p("3.3 Admin Portal", h2))
    admin_items = [
        "Admin Dashboard: overview entry points (risk monitoring, verification, logs).",
        "Admin Verification: reviews vendor documents and identity verification results.",
        "Admin Vendor Management: manages vendor records and access overrides (CBAC overrides).",
        "Admin Deliverables: manages vendor deliverables and assets.",
        "Scan Reports Tab (Deliverables): admin uploads scan/security reports (PDF/DOCX/TXT), views/deletes/downloads; scan results affect risk score.",
        "Admin Risk Dashboard: shows risk trends/history and vendor selection.",
        "Audit Logs Viewer: shows tamper‑evident log chain validation states.",
    ]
    story.append(
        ListFlowable([ListItem(_p(i, body), leftIndent=14) for i in admin_items], bulletType="bullet", leftIndent=18)
    )

    story.append(PageBreak())

    story.append(_p("4. Backend Modules (Flask API)", h1))
    story.append(_p("4.1 Authentication (JWT)", h2))
    story.append(
        _p(
            "The backend provides a unified /api/login endpoint. It checks Admin credentials first (admins table), then Vendor credentials (vendors table). "
            "On success it issues a JWT token with additional claims including role and user identifiers. These claims are enforced on admin‑only routes.",
            body,
        )
    )

    story.append(_p("4.2 Database Layer (SQLAlchemy Models)", h2))
    story.append(
        _p(
            "Core entities include Vendor, Admin, RiskScore, VendorRiskHistory, LogEntry (audit logs), Deliverable, Invoice, Notification, SupportTicket, "
            "VerificationHistory, VendorFaceEmbedding, and ProductScanReport (scan/security report storage). "
            "RiskScore inserts automatically populate VendorRiskHistory via an after_insert hook.",
            body,
        )
    )

    story.append(_p("4.3 Vendor Registration & Base Risk Calculation", h2))
    story.append(
        _p(
            "During /api/register_vendor, the system stores vendor details and computes a baseline risk score (0–1). "
            "This score is computed using deterministic rules (a neutral baseline adjusted by KYC status, breaches, and Pakistan verification outputs). "
            "The design supports ML scoring via Random Forest, but the production path uses deterministic scoring for stability and explainability.",
            body,
        )
    )

    story.append(_p("4.4 Pakistan Verification System (NTN + Business + Sector Risk)", h2))
    story.append(
        _p(
            "The PakistanVerificationSystem orchestrates three sub‑modules:<br/>"
            "• NTN verification: validates NTN against the Pakistan tax directory dataset.<br/>"
            "• Business verification: searches Yellow Pages datasets for business name/city/sector evidence.<br/>"
            "• Sector risk scorer: applies sector‑specific risk profiles and fraud indicators.<br/>"
            "Outputs are stored in vendor.pakistan_verification_result and can influence baseline risk.",
            body,
        )
    )

    story.append(_p("4.5 Face Recognition & Identity Consistency", h2))
    story.append(
        _p(
            "Model/Algorithms used:<br/>"
            "• Face detection & cropping: MTCNN (facenet‑pytorch).<br/>"
            "• Feature representation: ArcFace‑style embedding extractor (512‑D embedding) with a ResNet‑based model artifact.<br/>"
            "• Matching: Cosine similarity between embeddings.<br/>"
            "Risk impact: match confidence can adjust risk (e.g., mismatches increase risk, strong matches reduce risk).",
            body,
        )
    )

    story.append(_p("4.6 Dynamic Risk Engine", h2))
    story.append(
        _p(
            "DynamicRiskEngine adjusts risk in real time based on context such as request frequency, access time (outside working hours), and external IP usage. "
            "If the dynamic score increases risk compared to the current score, a new RiskScore record is written and logged.",
            body,
        )
    )

    story.append(_p("4.7 CBAC (Context‑Based Access Control)", h2))
    story.append(
        _p(
            "CBACEngine evaluates actions using rules that incorporate the latest risk score, working hours constraints, request rate limits, "
            "and sensitive action restrictions. The output can be allow/review/deny with reasons. "
            "Admins can override specific vendor permissions via access_overrides.",
            body,
        )
    )

    story.append(_p("4.8 Tamper‑Evident Audit Logging (Blockchain‑like)", h2))
    story.append(
        _p(
            "Every critical action is logged as a LogEntry. Each entry stores a SHA‑256 hash of its content plus the previous entry's hash, creating a hash chain. "
            "Any modification to a past log breaks integrity checks. The system supports chain verification for global views and data integrity for filtered views.",
            body,
        )
    )

    story.append(PageBreak())

    story.append(_p("5. Risk Scoring Engine (End‑to‑End)", h1))
    story.append(_p("5.1 Risk Score Storage & History", h2))
    story.append(
        _p(
            "RiskScore is stored as a float in the range 0.0–1.0. Each new RiskScore insert automatically writes a VendorRiskHistory row "
            "for time‑series dashboards and trend analytics.",
            body,
        )
    )

    story.append(_p("5.2 Baseline Risk Calculation (Deterministic)", h2))
    story.append(
        _p(
            "The baseline risk begins from a neutral value and is adjusted using business properties and verification outcomes. "
            "Examples include lowering risk for verified NTN/business and raising risk for failed checks or suspicious signals. "
            "Scores are clamped to [0, 1] and mapped to levels (low/medium/high/critical) using thresholds.",
            body,
        )
    )

    story.append(_p("5.3 ML Risk Model (Random Forest) — Training & Usage", h2))
    story.append(
        _p(
            "The project includes a RandomForestClassifier trained on synthetic vendor data. "
            "The training pipeline generates features such as years in business, employee count, revenue, breaches, KYC status, "
            "certification count, and country risk. The model predicts a high‑risk label, and artifacts are stored as joblib files. "
            "This module supports future ML‑driven scoring, but current production scoring is deterministic for predictable outcomes.",
            body,
        )
    )

    story.append(_p("5.4 Scan/Security Report Integration (Deliverables → Scan Reports)", h2))
    story.append(
        _p(
            "Admin uploads scan/security reports per vendor product. The system stores metadata and extracts a scan risk score from the report "
            "(PDF/DOCX/TXT) when the score field is left blank; otherwise it uses the manually provided score. "
            "Scan score is normalized to 0–1, then combined with the previous vendor risk score using weighted addition.",
            body,
        )
    )

    story.append(_p("Scan Risk Combination Formula", h2))
    story.append(
        _p(
            "normalized_scan_score = scan_score / max_scan_score<br/>"
            "final_risk_score = (previous_risk_score * w_prev) + (normalized_scan_score * w_scan)<br/>"
            "Constraints: final_risk_score is clamped to [0, 1]. Weights are normalized so (w_prev + w_scan) = 1.",
            body,
        )
    )

    story.append(_p("5.5 Risk Drift Detection", h2))
    story.append(
        _p(
            "A scheduled check analyzes recent risk history to detect consecutive increases and raises drift alerts. "
            "This highlights vendors with steadily increasing risk for admin review.",
            body,
        )
    )

    story.append(PageBreak())

    story.append(_p("6. Operational Modules", h1))
    ops_items = [
        "Deliverables: vendors submit deliverables with file/picture assets; admins can review, download, edit status, and delete.",
        "Invoices: vendor invoices are managed and can be listed through vendor endpoints; demo invoices can be generated if empty.",
        "Notifications: system can store and display alerts/info/warnings to vendors.",
        "Support Tickets: vendors can open tickets; admins can respond; status is tracked.",
        "Verification History: tracks Pakistan verification runs and results for traceability.",
    ]
    story.append(ListFlowable([ListItem(_p(i, body), leftIndent=14) for i in ops_items], bulletType="bullet", leftIndent=18))

    story.append(_p("7. Deployment & Runtime", h1))
    story.append(
        _p(
            "The project supports Docker Compose deployment with a PostgreSQL container, a backend service, and a frontend service. "
            "Backend uses gunicorn in container builds. Environment variables configure DATABASE_URL and JWT secrets.",
            body,
        )
    )

    story.append(_p("8. Security Considerations & Limitations", h1))
    story.append(
        _p(
            "• Face verification is an AI‑based biometric consistency check, not a government biometric verification service.<br/>"
            "• Liveness: robust liveness (anti‑spoof) requires active challenges and/or dedicated anti‑spoof models; the project includes a lightweight head‑turn check path and UI guidance, but high‑security deployments should use mature anti‑spoofing models and device‑level signals.<br/>"
            "• Scan report extraction depends on report text quality; structured scan formats yield best extraction accuracy.<br/>"
            "• CBAC rules are policy‑based and can be extended with IP reputation/geo services for production hardening.",
            body,
        )
    )

    story.append(_p("9. Appendix: Key Algorithms Used", h1))
    algos = [
        "ArcFace‑style face embeddings (512‑D) + cosine similarity for identity consistency checks.",
        "MTCNN face detection/cropping (facenet‑pytorch).",
        "Random Forest classifier (scikit‑learn) for ML risk model training and future inference usage.",
        "SHA‑256 hash chaining for tamper‑evident audit logs (blockchain‑like integrity).",
        "Rule‑based Pakistan verification (NTN lookup, Yellow Pages business verification, sector risk profiles).",
        "Dynamic risk adjustment rules (request frequency, time‑based access, IP type).",
        "Weighted risk combination for scan report integration (normalized scan score + previous risk).",
    ]
    story.append(ListFlowable([ListItem(_p(i, body), leftIndent=14) for i in algos], bulletType="bullet", leftIndent=18))

    doc.build(story)


if __name__ == "__main__":
    build_pdf("AVRAS_Full_System_Report.pdf")
