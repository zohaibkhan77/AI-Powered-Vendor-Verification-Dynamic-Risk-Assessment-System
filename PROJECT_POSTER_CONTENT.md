# AI-POWERED VENDOR RISK ASSESSMENT SYSTEM (AVRAS)

**Student Name (ID)** | **Name of (Supervisor)**
Department of Cyber Security, National Cyber Security Academy
Email: [Insert Email]

---

## 1. Motivation
Vendor risk management is a critical defense against supply chain attacks. However, traditional methods are manual, time-consuming, and prone to human error. In the context of Pakistan, the lack of centralized digital verification often leads to fraud. AVRAS aims to bridge this gap by integrating **Artificial Intelligence**, **Biometric Verification**, and **Cryptographic Integrity** into a unified platform.

## 2. Problem Statement
Most existing vendor management systems rely on static data entry and lack real-time security controls. They suffer from:
*   **Weak Identity Verification**: No checks against local impostors using stolen CNICs.
*   **Static Access Control**: Permissions do not adapt to risky behavior or context.
*   **Mutable Audit Logs**: Database administrators can tamper with logs to hide malicious activity.
*   **Manual Due Diligence**: verifying NTN and business status is a slow, manual process.

## 3. Proposed Framework
AVRAS introduces a multi-layered security architecture:

1.  **Verification Layer**:
    *   **Face Recognition**: ArcFace (ResNet50) compares live selfies with CNIC scans.
    *   **Pakistan Data Verification**: Automates checks against Tax Directory (NTN) and Yellow Pages.
2.  **Risk Engine**:
    *   **ML Model**: Random Forest classifier predicts risk based on history and KYC.
    *   **Dynamic Scoring**: Adjusts risk in real-time based on behavior (IP, Time).
3.  **Security Core**:
    *   **CBAC**: Context-Based Access Control grants/denies access dynamically.
    *   **Immutable Logs**: SHA-256 hash chaining ensures audit trails cannot be altered.

*(Insert System Architecture Diagram Here)*

## 4. Objectives
1.  **Automate Identity Verification**: Develop a localized face recognition system optimized for Pakistani CNIC images.
2.  **Ensure Data Integrity**: Implement a blockchain-like hash chain to detect any tampering in audit logs immediately.
3.  **Dynamic Access Control**: Create a decision engine that restricts access based on real-time risk scores.
4.  **Local Business Validation**: Integrate Pakistan-specific data sources (NTN, Sector profiles) for automated due diligence.

## 5. Experimental Results

### A. Face Verification Performance
| Metric | Value |
| :--- | :--- |
| **Accuracy** | **95.4%** |
| **False Acceptance Rate** | **0.08%** |
| **Optimal Threshold** | **0.40** |

*Figure 1: Comparison of raw vs. enhanced CNIC images showing improved feature extraction.*

### B. Audit Log Integrity
*   **Detection Rate**: 100% of tampering attempts were detected.
*   **Mechanism**: Modifying Log $N$ invalidates the hash chain for all logs $>N$.

### C. Risk Assessment Accuracy
| Model | Accuracy | Key Features |
| :--- | :--- | :--- |
| **Random Forest** | **~88%** | Previous Breaches, KYC Status |

### D. System Performance
*   **Access Decision Latency**: 45ms (Target: <100ms)
*   **Verification Speed**: <1.2s per vendor.

## 6. Conclusion
AVRAS successfully demonstrates that combining AI-driven risk assessment with cryptographic security significantly enhances vendor due diligence. The system is particularly effective in the Pakistani context, offering a robust defense against fraud and supply chain risks.

## 7. References
1.  Deng, J., et al. "ArcFace: Additive Angular Margin Loss for Deep Face Recognition." CVPR 2019.
2.  Sandhu, R., et al. "Role-Based Access Control Models." IEEE Computer 1996.
3.  NIST SP 800-161, "Supply Chain Risk Management Practices."
