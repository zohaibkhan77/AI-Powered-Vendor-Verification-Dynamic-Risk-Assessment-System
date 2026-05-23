# AVRAS Project Structure

Complete file structure of the AVRAS (AI Vendor Risk Assessment System) project.

```
avras/
│
├── 📁 backend/                          # Flask Backend Application
│   ├── 📁 app/                          # Main application package
│   │   ├── __init__.py                  # Package initialization
│   │   ├── models.py                    # SQLAlchemy database models
│   │   │                                #   - Vendor
│   │   │                                #   - RiskScore
│   │   │                                #   - LogEntry
│   │   ├── schemas.py                   # Pydantic schemas for validation
│   │   ├── database.py                  # Database configuration & initialization
│   │   ├── cbac.py                      # Context-Based Access Control engine
│   │   ├── logging_utils.py             # Tamper-proof audit logging system
│   │   │
│   │   └── 📁 ml_model/                 # Machine Learning components
│   │       ├── __init__.py              # ML model loader & predictor
│   │       ├── train_model.py           # Model training script
│   │       └── 📁 model_artifacts/      # Trained model files (generated)
│   │           ├── risk_model.joblib    # Trained Random Forest model
│   │           └── feature_info.joblib  # Feature metadata
│   │
│   ├── requirements.txt                 # Python dependencies
│   ├── config.py                        # Flask configuration
│   ├── run.py                           # Flask application entry point
│   ├── Dockerfile                       # Backend Docker image
│   └── .gitignore                       # Git ignore rules
│
├── 📁 frontend/                         # React Frontend Application
│   ├── 📁 public/                       # Static files
│   │   └── index.html                   # HTML template
│   │
│   ├── 📁 src/                          # React source code
│   │   ├── 📁 components/               # React components
│   │   │   ├── VendorList.js           # Vendor listing component
│   │   │   ├── VendorRegistration.js   # Vendor registration form
│   │   │   ├── AccessControl.js        # Access control evaluation UI
│   │   │   └── AuditLogs.js            # Audit logs viewer
│   │   │
│   │   ├── 📁 services/                 # API service layer
│   │   │   └── api.js                   # Axios API client
│   │   │
│   │   ├── App.js                       # Main React component
│   │   ├── App.css                      # App styles (Tailwind)
│   │   ├── index.js                     # React entry point
│   │   └── index.css                    # Global styles
│   │
│   ├── package.json                     # Node.js dependencies
│   ├── tailwind.config.js              # Tailwind CSS configuration
│   ├── postcss.config.js               # PostCSS configuration
│   ├── Dockerfile                       # Frontend Docker image
│   ├── nginx.conf                       # Nginx configuration
│   └── .gitignore                      # Git ignore rules
│
├── docker-compose.yml                   # Docker Compose configuration
├── README.md                            # Main project documentation
├── QUICKSTART.md                        # Quick start guide
├── PYCHARM_SETUP.md                     # PyCharm-specific setup guide
├── PROJECT_STRUCTURE.md                 # This file
└── .gitignore                           # Root git ignore rules

```

## 📋 File Descriptions

### Backend Files

| File | Purpose |
|------|---------|
| `app/models.py` | Database models (Vendor, RiskScore, LogEntry) |
| `app/schemas.py` | Pydantic schemas for request/response validation |
| `app/database.py` | Database connection and initialization |
| `app/cbac.py` | Context-Based Access Control engine with rules |
| `app/logging_utils.py` | Tamper-proof audit logging with hash chains |
| `app/ml_model/__init__.py` | ML model loader and prediction interface |
| `app/ml_model/train_model.py` | Model training script (Random Forest) |
| `run.py` | Flask application with all API endpoints |
| `config.py` | Flask configuration settings |
| `requirements.txt` | Python package dependencies |

### Frontend Files

| File | Purpose |
|------|---------|
| `src/App.js` | Main React application component |
| `src/components/VendorList.js` | Displays all vendors with risk scores |
| `src/components/VendorRegistration.js` | Vendor registration form |
| `src/components/AccessControl.js` | Access control decision interface |
| `src/components/AuditLogs.js` | Audit logs viewer with integrity check |
| `src/services/api.js` | API client for backend communication |
| `package.json` | Node.js dependencies and scripts |

### Configuration Files

| File | Purpose |
|------|---------|
| `docker-compose.yml` | Multi-container Docker setup |
| `backend/Dockerfile` | Backend container image |
| `frontend/Dockerfile` | Frontend container image |
| `frontend/nginx.conf` | Nginx reverse proxy config |
| `.gitignore` | Git ignore patterns |

## 🔑 Key Components

### 1. Database Models (`app/models.py`)
- **Vendor**: Stores vendor information and risk features
- **RiskScore**: Stores ML-generated risk scores with timestamps
- **LogEntry**: Tamper-proof audit logs with hash chains

### 2. ML Model (`app/ml_model/`)
- **Algorithm**: Random Forest Classifier
- **Features**: 7 features (years, employees, revenue, breaches, KYC, certs, country)
- **Output**: Risk probability (0.0 to 1.0)

### 3. CBAC Engine (`app/cbac.py`)
- **Rules**: Working hours, request limits, sensitive actions, IP checks
- **Decisions**: allow, deny, review
- **Context**: Risk score, time, location, behavior

### 4. Audit Logging (`app/logging_utils.py`)
- **Hash Chain**: Each log links to previous via SHA-256 hash
- **Integrity Check**: Verifies chain hasn't been tampered
- **Immutable**: Once written, logs cannot be altered

### 5. API Endpoints (`run.py`)
- `GET /api/health` - Health check
- `POST /api/register_vendor` - Register new vendor
- `GET /api/vendors` - List all vendors
- `POST /api/access_decision` - Evaluate access control
- `GET /api/logs` - Get audit logs
- `POST /api/retrain_model` - Retrain ML model

## 🚀 Getting Started

1. **Quick Start**: See [QUICKSTART.md](QUICKSTART.md)
2. **PyCharm Setup**: See [PYCHARM_SETUP.md](PYCHARM_SETUP.md)
3. **Full Documentation**: See [README.md](README.md)

## 📊 Data Flow

```
User Input → Frontend → API → Backend
                                    ↓
                            Database (PostgreSQL)
                                    ↓
                            ML Model (Risk Score)
                                    ↓
                            CBAC Engine (Decision)
                                    ↓
                            Audit Logger (Log Entry)
                                    ↓
                            Response → Frontend → User
```

## 🔐 Security Features

1. **Risk-Based Access**: ML-driven risk assessment
2. **Context-Aware**: Time, location, behavior analysis
3. **Tamper-Proof Logs**: Cryptographic hash chains
4. **JWT Ready**: Authentication framework in place

---

**Project Status**: ✅ Complete and Ready to Use


