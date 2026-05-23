# Integration Plan: External CNIC Verification Module

## 1. Analysis & Preparation
*   **Source Analysis:** Analyze the provided external module structure (`KYC-API-for-Pakistani-CNIC...`) to identify reusable logic for YOLOv8 detection and OCR.
*   **Dependency Check:** Verify if `ultralytics` (YOLOv8) and `paddleocr` / `easyocr` are compatible with the current `python:3.9-slim` backend environment.
*   **Architecture Design:** Design the `CNICVerificationService` class to encapsulate the external logic without polluting the main codebase.

## 2. Backend Implementation (AVRAS)
### A. Service Layer (`backend/app/services/cnic_verification_service.py`)
*   Create a new service that handles:
    1.  **Card Detection:** Load the YOLOv8 model (from the external module's weights) to detect if a valid CNIC is present.
    2.  **Face Extraction:** Crop the face from the detected card region (to be passed to our *existing* ArcFace module).
    3.  **OCR Data Extraction:** Use EasyOCR/PaddleOCR to extract "CNIC Number", "Issue Date", and "Expiry Date".
*   **Interface:** `verify_cnic(front_image_path, back_image_path) -> dict`

### B. Route Integration (`backend/app/routes.py`)
*   Update the `upload_document` endpoint (or create a new `verify_cnic` endpoint).
*   **Flow:**
    1.  Receive `CNIC Front` & `CNIC Back`.
    2.  Call `verify_cnic()`.
    3.  If valid, pass the `face_crop_path` to the *existing* `FaceVerifier` (ArcFace) for the Selfie match.
    4.  Log the extracted OCR data (CNIC Number, Expiry) into the `vendors` table and `audit_log`.

### C. Dependency Updates
*   Add `ultralytics`, `paddlepaddle`, `paddleocr` (or `easyocr`) to `backend/requirements.txt`.

## 3. Frontend Implementation (AVRAS)
### A. Vendor Registration (`VendorRegistration.js`)
*   Add a file input for **CNIC Back** (Front is already there).
*   Update the `handleSubmit` logic to send both images.

## 4. Documentation & Reporting
*   Draft the "External CNIC Verification Module Integration" section for the FYP report.
*   Detail the "Hybrid Verification Pipeline":
    *   **Step 1 (Physical Check):** YOLOv8 verifies it's a real card.
    *   **Step 2 (Data Check):** OCR extracts details & checks expiry.
    *   **Step 3 (Biometric Check):** ArcFace compares extracted crop vs. Selfie.

## 5. Constraint Verification
*   **Face Verification Logic:** Ensure `backend/app/face_recognition/inference.py` remains UNTOUCHED. It will simply receive a better-cropped face image from the new service instead of the raw upload.
*   **Audit Chain:** Ensure verification results are logged via `audit_logger`.

## Next Steps
1.  I will start by analyzing the external module to locate the YOLO weights and OCR scripts.
2.  Then I will create the `cnic_verification_service.py`.
