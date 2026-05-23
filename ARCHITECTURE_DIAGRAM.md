# Comprehensive System Architecture

This document outlines the detailed system architecture of the AVRAS (AI Vendor Risk Assessment System), including the **Face Recognition**, **Pakistan Verification System**, **Context-Based Access Control (CBAC)**, and **Tamper-Proof Logging** modules.

## High-Level Architecture Diagram

```mermaid
graph TD
    %% Users & Frontend
    Vendor([Vendor User]) -->|Uploads Docs & Selfie| VendorPortal[Vendor Portal (React)]
    Admin([Admin User]) -->|Monitors & Reviews| AdminDashboard[Admin Dashboard (React)]

    %% Frontend Components
    subgraph Frontend [Frontend Layer]
        VendorPortal -->|Live Selfie Capture| Liveness[Liveness Detection]
        VendorPortal -->|Input Data| RegForm[Registration Form]
        AdminDashboard -->|View Reports| RiskMonitor[Risk Monitor UI]
        AdminDashboard -->|Audit| LogViewer[Log Viewer UI]
    end

    %% Backend Entry
    Frontend -->|HTTPS/REST API| API[Flask API Gateway]

    %% Backend Modules
    subgraph Backend [Backend Layer (Python/Flask)]
        
        %% Face Recognition Module
        subgraph FaceRec [Face Recognition Module]
            API -->|Image Data| FaceEngine[Face Engine]
            FaceEngine -->|Extract Embeddings| ArcFace[ArcFace Model (ResNet50)]
            FaceEngine -->|Verify Identity| FaceMatcher[Face Matcher 1:1]
        end

        %% Pakistan Verification System
        subgraph Verification [Pakistan Verification System]
            API -->|Business Data| VerifOrch[Verification Orchestrator]
            
            VerifOrch -->|Query| NTNEngine[NTN Verification Engine]
            NTNEngine -->|Lookup| TaxData[(Tax Directory 2018)]
            
            VerifOrch -->|Query| BizVerifier[Business Verifier]
            BizVerifier -->|Lookup| YPData[(Yellow Pages DB)]
            
            VerifOrch -->|Analyze| SectorScorer[Sector Risk Scorer]
            SectorScorer -->|Rules| SectorRules[Sector Risk Profiles]
        end

        %% Risk Assessment
        subgraph RiskEngine [Dynamic Risk Engine]
            VerifOrch -->|Verification Results| RiskCalc[Risk Calculator]
            FaceEngine -->|Identity Confidence| RiskCalc
            RiskCalc -->|Features| MLModel[ML Risk Model (Random Forest)]
            MLModel -->|Predict| RiskScore[Overall Risk Score]
        end

        %% Access Control
        subgraph Security [Security & Access]
            API -->|Request Access| CBAC[CBAC Module]
            RiskScore -->|Input| CBAC
            CBAC -->|Evaluate| PolicyEngine[Policy Engine]
            PolicyEngine -->|Decision| AccessDecision{Access Decision}
        end

        %% Logging
        subgraph Logging [Audit & Storage]
            API -->|Log Action| Logger[Audit Logger]
            Logger -->|Hash| SHA256[SHA-256 Hasher]
            SHA256 -->|Chain| HashChain[Immutable Hash Chain]
            
            AccessDecision -->|Record| DB[(PostgreSQL Database)]
            RiskScore -->|Store| DB
            HashChain -->|Persist| DB
        end
    end

    %% Data Flow
    AccessDecision -->|Allow/Deny| AdminDashboard
    AccessDecision -->|Status Update| VendorPortal
```

## Component Details

### 1. Face Recognition Module
*   **Model**: ArcFace with ResNet50 backbone.
*   **Function**: Extracts 512-dimensional embeddings from face images.
*   **Process**:
    1.  **Liveness Detection**: Frontend captures live video frames to ensure presence.
    2.  **Face Detection**: Backend detects faces in uploaded ID card and live selfie.
    3.  **Embedding Extraction**: ArcFace model converts faces to vector embeddings.
    4.  **Matching**: Cosine similarity is calculated between ID and Selfie embeddings.
    5.  **Result**: Identity verification confidence score contributes to the overall risk profile.

### 2. Pakistan Verification System
A specialized orchestration layer for verifying Pakistani business entities.
*   **NTN Verification Engine**:
    *   Verifies National Tax Numbers (NTN) against the **Tax Directory of Pakistan 2018**.
    *   Validates business name consistency.
*   **Business Verifier**:
    *   Cross-references business details with **Yellow Pages of Pakistan** datasets.
    *   Validates location (City) and Sector.
*   **Sector Risk Scorer**:
    *   Uses predefined risk profiles (`PAKISTANI_SECTOR_RISKS`) for sectors like Textile, IT, Trading, etc.
    *   Adjusts risk based on employee count and revenue.
    *   Detects fraud patterns (e.g., high revenue with very few employees).

### 3. Dynamic Risk Engine
Aggregates data from all sources to calculate a single `Overall Risk Score` (0.0 to 1.0).
*   **Inputs**:
    *   NTN Verification Status (Verified/Failed)
    *   Business Verification Confidence
    *   Sector Base Risk & Volatility
    *   Face Recognition Match Score
    *   ML Model Predictions (based on historical data)
*   **Output**: Risk Level (Low, Medium, High, Critical) used by the CBAC module.

### 4. Context-Based Access Control (CBAC)
Determines if a user or vendor can perform specific actions based on the current context.
*   **Context Factors**:
    *   Current Risk Score
    *   Time of Day (Working hours vs. After hours)
    *   IP Address Location
    *   Request Frequency
*   **Decision**: Dynamic approval or rejection of API requests.

### 5. Tamper-Proof Audit Logging
Ensures all system actions are recorded immutably.
*   **Mechanism**: Each log entry contains a SHA-256 hash of its content + the hash of the *previous* log entry.
*   **Integrity**: This creates a blockchain-like chain where any modification to a past log would invalidate the entire chain.
