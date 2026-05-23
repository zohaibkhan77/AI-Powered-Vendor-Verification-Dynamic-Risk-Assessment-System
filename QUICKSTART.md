# AVRAS Quick Start Guide

## 🚀 Fastest Way to Get Started

### Using Docker (Recommended - 3 commands)

```bash
# 1. Navigate to project directory
cd avras

# 2. Start everything
docker-compose up --build

# 3. Open browser
# Frontend: http://localhost:3000
# Backend: http://localhost:5000/api/health
```

That's it! Docker will:
- Set up PostgreSQL database
- Install all dependencies
- Train the ML model
- Start backend and frontend

---

## 📋 Manual Setup (Step by Step)

### 1. Backend Setup (5 minutes)

```bash
# Navigate to backend
cd backend

# Create virtual environment
python -m venv venv

# Activate (Windows)
venv\Scripts\activate
# Activate (Mac/Linux)
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Create .env file (copy from .env.example or create manually)
# DATABASE_URL=postgresql://avras_user:avras_pass@localhost:5432/avrasdb
# SECRET_KEY=your_super_secret_key_avras_2024
# JWT_SECRET_KEY=jwt_super_secret_key_avras_2024

# Train ML model
python -m app.ml_model.train_model

# Run backend
python run.py
```

### 2. Frontend Setup (2 minutes)

```bash
# Navigate to frontend (in new terminal)
cd frontend

# Install dependencies
npm install

# Start development server
npm start
```

### 3. Database Setup

**Option A: Docker (Easiest)**
```bash
docker-compose up db -d
```

**Option B: Local PostgreSQL**
```sql
CREATE DATABASE avrasdb;
CREATE USER avras_user WITH PASSWORD 'avras_pass';
GRANT ALL PRIVILEGES ON DATABASE avrasdb TO avras_user;
```

---

## ✅ Verify Installation

1. **Backend Health**: http://localhost:5000/api/health
   - Should return: `{"status": "healthy"}`

2. **Frontend**: http://localhost:3000
   - Should show AVRAS dashboard

3. **Test Registration**:
   - Go to "Register Vendor" tab
   - Fill form and submit
   - Check "Vendors" tab for results

---

## 🎯 First Steps After Setup

1. **Register a Vendor**
   - Name: "Test Vendor"
   - Email: "test@vendor.com"
   - Category: "IT Services"
   - Fill other fields
   - Submit and see risk score

2. **View Risk Assessment**
   - Go to "Vendors" tab
   - See risk scores and levels

3. **Test Access Control**
   - Go to "Access Control" tab
   - Enter vendor ID: 1
   - Select action: "view_document"
   - Click "Evaluate Access"
   - See decision (allow/deny/review)

4. **Check Audit Logs**
   - Go to "Audit Logs" tab
   - See all logged activities
   - Verify integrity status

---

## 🐛 Common Issues

### "Module not found"
```bash
# Solution: Install dependencies
cd backend
pip install -r requirements.txt
```

### "Database connection error"
```bash
# Solution: Check PostgreSQL is running
# Or use Docker: docker-compose up db -d
```

### "Model not found"
```bash
# Solution: Train the model
cd backend
python -m app.ml_model.train_model
```

### "Port already in use"
```bash
# Solution: Change port in run.py or stop other process
```

---

## 📚 Next Steps

- Read [README.md](README.md) for detailed documentation
- Read [PYCHARM_SETUP.md](PYCHARM_SETUP.md) for PyCharm-specific setup
- Explore the codebase
- Customize risk assessment rules
- Add more features

---

**Need Help?** Check the troubleshooting section in README.md


