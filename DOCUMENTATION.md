# AI-Powered Vendor Verification & Risk Assessment System (AVRAS) - FYP Documentation

## 1. Architecture Diagram

The system follows a Microservices-based architecture containerized with Docker.

```mermaid
graph TD
    Client[Frontend (React.js)] <-->|REST API / JSON| API_Gateway[Flask Backend API]
    
    subgraph "Backend Services"
        API_Gateway --> Auth[Authentication Service (JWT)]
        API_Gateway --> FR[Face Verification Module (ArcFace)]
        API_Gateway --> Risk[Risk Assessment Engine (Random Forest)]
        API_Gateway --> DB[(PostgreSQL Database)]
    end
    
    subgraph "AI Models"
        FR -->|Load| ArcFace_Model[ResNet-50 + ArcFace Weights]
        Risk -->|Load| RF_Model[Risk Scorer Model]
    end
    
    subgraph "Data Storage"
        DB -->|Store| Vendors[Vendor Data]
        DB -->|Store| Logs[Verification Logs]
        FR -.->|Read Only| Dataset[ID Dataset (Local)]
    end
```

**Flow:**
1.  **User Upload:** User uploads Selfie and ID Card via Frontend.
2.  **API Handling:** Flask receives images (multipart/form-data).
3.  **Preprocessing:** Images are resized to 112x112 and normalized.
4.  **Inference:**
    *   Images passed to ResNet-50 (ArcFace).
    *   512-D embeddings generated.
    *   Cosine similarity calculated.
5.  **Risk Scoring:** Similarity score determines Risk Level (Low/Medium/High).
6.  **Response:** JSON response with score and disclaimer sent back to Frontend.
7.  **Cleanup:** Raw images are deleted from memory/disk immediately after processing.

---

## 2. Dataset Usage Explanation

**Dataset Source:** Local `id_dataset` (Academic/Synthetic Data).

**Structure:**
*   `/files/[set_id]/`: Contains pairs of Selfie and ID Card images.
*   `Selfie_ID.xlsx`: Metadata (Age, Gender, Resolution, etc.).

**Preprocessing Pipeline:**
1.  **Pair Generation:**
    *   **Positive Pairs (Label 1):** Selfie + ID from the same `set_id`.
    *   **Negative Pairs (Label 0):** Selfie + ID from different `set_id`s.
2.  **Face Detection:** Faces are detected and cropped (simulated/assumed centered for this phase).
3.  **Normalization:** Pixel values normalized to [-1, 1].
4.  **Splitting:**
    *   **Training (70%):** Used to train ArcFace weights.
    *   **Validation (15%):** Used to tune hyperparameters.
    *   **Test (15%):** Used for final performance evaluation.

**Purpose:** This dataset trains the model to learn *identity-invariant* features, allowing it to verify faces it has never seen before (One-Shot Learning).

---

## 3. ISO/IEC 15408 (Common Criteria) Mapping

This project aligns with **ISO/IEC 15408** security evaluation criteria:

| Common Criteria Component | Project Implementation |
| :--- | :--- |
| **Target of Evaluation (TOE)** | The Vendor Identity Verification Module. |
| **Security Problem Definition** | Unauthorized vendors attempting to bypass identity checks using fake/stolen IDs. |
| **Security Objectives** | Ensure high confidence (Low FAR) in identity matching; Protect user privacy (no storage). |
| **Security Functional Requirements (SFR)** | **FIA_UAU.1 (Authentication):** System verifies identity before granting 'verified' status.<br>**FDP_RIP.1 (Residual Information Protection):** Images deleted immediately after processing.<br>**FAU_GEN.1 (Audit Data Generation):** Logs verification attempts and scores (without PII). |
| **Security Assurance Requirements (SAR)** | **EAL2 (Structurally Tested):** Architecture is modular, tested with unit tests, and delivered with design documentation. |

---

## 4. Viva-Ready Explanation Paragraph

"My project is an **AI-Powered Vendor Verification System** designed to automate the KYC (Know Your Customer) process for vendor onboarding. Unlike traditional manual checks or reliance on external APIs like NADRA (which are restricted), I developed a custom **Face Verification Engine** using **ArcFace** and **ResNet-50**. The system takes a live selfie and an ID card photo, maps them into a 512-dimensional vector space, and calculates their **Cosine Similarity**. If the score exceeds **0.80**, the identity is verified with high confidence. Crucially, the system is designed with **Privacy by Design** principles—it performs the check in real-time and **deletes the raw images immediately**, storing only the confidence score and audit logs. This ensures compliance with data protection standards while providing a scalable, secure, and automated solution for vendor risk assessment."
