# AVRAS - AI Vendor Risk Assessment System

A comprehensive AI-powered vendor risk assessment system with Context-Based Access Control (CBAC), tamper-proof audit logging, and machine learning-based risk scoring.

## 🏗️ Project Structure

```
avras/
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── models.py          # Database models (Vendor, RiskScore, LogEntry)
│   │   ├── schemas.py          # Pydantic schemas
│   │   ├── database.py         # Database configuration
│   │   ├── cbac.py             # Context-Based Access Control engine
│   │   ├── logging_utils.py    # Tamper-proof audit logging
│   │   └── ml_model/
│   │       ├── __init__.py     # ML model loader
│   │       ├── train_model.py  # Model training script
│   │       └── model_artifacts/ # Trained model files
│   ├── requirements.txt
│   ├── Dockerfile
│   ├── config.py
│   └── run.py                  # Flask application entry point
├── frontend/
│   ├── src/
│   │   ├── components/         # React components
│   │   ├── services/           # API service layer
│   │   ├── App.js
│   │   └── index.js
│   ├── public/
│   ├── package.json
│   ├── Dockerfile
│   └── nginx.conf
├── docker-compose.yml
└── README.md
```

## 🚀 Quick Start

### Option 1: Using Docker (Recommended)

1. **Clone/Navigate to the project directory:**
   ```bash
   cd avras
   ```

2. **Start all services:**
   ```bash
   docker-compose up --build
   ```

3. **Access the application:**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000
   - Database: localhost:5432

### Option 2: Manual Setup

#### Backend Setup

1. **Navigate to backend directory:**
   ```bash
   cd backend
   ```

2. **Create virtual environment:**
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

3. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

4. **Set up PostgreSQL database:**
   - Install PostgreSQL
   - Create database: `createdb avrasdb`
   - Create user: `createuser avras_user`
   - Set password: `ALTER USER avras_user WITH PASSWORD 'avras_pass';`

5. **Create `.env` file in backend directory:**
   ```env
   DATABASE_URL=postgresql://avras_user:avras_pass@localhost:5432/avrasdb
   SECRET_KEY=your_super_secret_key_avras_2024
   JWT_SECRET_KEY=jwt_super_secret_key_avras_2024
   JWT_ACCESS_TOKEN_EXPIRES=3600
   ```

6. **Train the ML model:**
   ```bash
   python -m app.ml_model.train_model
   ```

7. **Run the backend:**
   ```bash
   python run.py
   ```

#### Frontend Setup

1. **Navigate to frontend directory:**
   ```bash
   cd frontend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start development server:**
   ```bash
   npm start
   ```

4. **Access the application:**
   - Frontend: http://localhost:3000

## 📋 Features

### 1. **Vendor Registration & Risk Assessment**
   - Register vendors with comprehensive information
   - Automatic ML-based risk score calculation
   - Risk levels: Low, Medium, High, Critical

### 2. **Advanced Verification Modules**
   - **Face Recognition**: ArcFace (ResNet50) based identity verification matching live selfies against ID cards.
   - **Pakistan Verification System**:
     - **NTN Verification**: Real-time validation against Pakistan Tax Directory 2018.
     - **Business Verification**: Cross-referencing with Yellow Pages of Pakistan.
     - **Sector Risk Scoring**: Specialized risk profiles for Pakistani sectors (Textile, IT, etc.).

### 3. **Context-Based Access Control (CBAC)**
   - Dynamic access decisions based on:
     - Vendor risk score
     - Time of access (working hours)
     - Request frequency
     - Action sensitivity
     - IP address patterns

### 4. **Tamper-Proof Audit Logging**
   - Blockchain-like hash chain for log integrity
   - SHA-256 hashing of log entries
   - Automatic integrity verification
   - Immutable audit trail

### 5. **Machine Learning Risk Model**
   - Random Forest classifier
   - Features: years in business, employee count, revenue, breaches, KYC status, certifications, country risk
   - Automatic retraining capability

### 6. **Dashboard & UI**
   - Vendor list with risk scores
   - Vendor registration form
   - Access control evaluation interface
   - Audit logs viewer with integrity status

## 🔌 API Endpoints

### Health Check
```
GET /api/health
```

### Vendor Management
```
POST /api/register_vendor
GET /api/vendors
```

### Access Control
```
POST /api/access_decision
```

### Audit Logs
```
GET /api/logs?vendor_id={id}
```

### Model Management
```
POST /api/retrain_model
```

## 📝 Example API Usage

### Register a Vendor
```bash
curl -X POST http://localhost:5000/api/register_vendor \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Vendor",
    "email": "test@vendor.com",
    "company": "Test Corp",
    "category": "it",
    "country": "USA",
    "kyc_status": true,
    "years_in_business": 5,
    "employee_count": 50,
    "annual_revenue": 5000000,
    "previous_breaches": 0
  }'
```

### Get All Vendors
```bash
curl http://localhost:5000/api/vendors
```

### Evaluate Access Decision
```bash
curl -X POST http://localhost:5000/api/access_decision \
  -H "Content-Type: application/json" \
  -d '{
    "vendor_id": 1,
    "action": "view_document",
    "ip_address": "192.168.1.100",
    "request_count": 5
  }'
```

### Get Audit Logs
```bash
curl http://localhost:5000/api/logs
```

## 🛠️ Technology Stack

### Backend
- **Flask** - Web framework
- **PostgreSQL** - Database
- **SQLAlchemy** - ORM
- **scikit-learn** - Machine learning
- **Flask-JWT-Extended** - Authentication
- **Flask-CORS** - CORS handling

### Frontend
- **React** - UI framework
- **Axios** - HTTP client
- **Tailwind CSS** - Styling
- **Chart.js** - Data visualization

### DevOps
- **Docker** - Containerization
- **Docker Compose** - Multi-container orchestration
- **Nginx** - Reverse proxy (production)

## 🔒 Security Features

1. **Risk-Based Access Control** - Access decisions based on ML risk scores
2. **Context-Aware Policies** - Time, location, and behavior-based rules
3. **Tamper-Proof Logging** - Cryptographic hash chains for audit integrity
4. **JWT Authentication** - Secure token-based authentication (ready for implementation)

## 📊 ML Model Details

- **Algorithm**: Random Forest Classifier
- **Features**: 7 features (years in business, employee count, revenue, breaches, KYC status, certifications, country risk)
- **Training Data**: Synthetic data (2000 samples)
- **Accuracy**: ~85-90% (varies with training data)

## 🧪 Testing

### Backend Health Check
```bash
curl http://localhost:5000/api/health
```

### Test Vendor Registration
Use the frontend registration form or the curl command above.

## 📦 Deployment

### Production Considerations

1. **Environment Variables**: Update `.env` with production secrets
2. **Database**: Use managed PostgreSQL service
3. **SSL/TLS**: Configure HTTPS for production
4. **Scaling**: Use load balancer for multiple backend instances
5. **Monitoring**: Add logging and monitoring tools

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## 📄 License

This project is provided as-is for educational and demonstration purposes.

## 🆘 Troubleshooting

### Database Connection Issues
- Ensure PostgreSQL is running
- Check DATABASE_URL in `.env` file
- Verify database credentials

### ML Model Not Found
- Run `python -m app.ml_model.train_model` to generate the model
- Check that `model_artifacts/` directory exists

### Frontend Not Connecting to Backend
- Verify backend is running on port 5000
- Check CORS settings in `run.py`
- Update API_BASE_URL in `frontend/src/services/api.js` if needed

### Docker Issues
- Ensure Docker and Docker Compose are installed
- Check port availability (3000, 5000, 5432)
- Review logs: `docker-compose logs`

## 📞 Support

For issues or questions, please check the troubleshooting section or create an issue in the repository.

---

**Built with ❤️ for secure vendor risk assessment**


