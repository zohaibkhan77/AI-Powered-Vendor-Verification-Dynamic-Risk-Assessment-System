# PyCharm Setup Guide for AVRAS

This guide will help you set up and run the AVRAS project in PyCharm.

## Prerequisites

- PyCharm Professional or Community Edition
- Python 3.8 or higher
- Node.js 16+ and npm
- PostgreSQL 12+ (or use Docker)
- Docker Desktop (optional, for containerized setup)

## Step 1: Open Project in PyCharm

1. **Open PyCharm**
2. **File → Open** (or `Ctrl+O` / `Cmd+O`)
3. Navigate to the `avras` folder
4. Click **OK**

## Step 2: Configure Python Interpreter

1. **File → Settings** (or `Ctrl+Alt+S` / `Cmd+,`)
2. Navigate to **Project: avras → Python Interpreter**
3. Click the gear icon → **Add...**
4. Select **New Environment** → **Virtualenv**
5. Choose location: `backend/venv`
6. Select Python 3.8+ interpreter
7. Click **OK**

## Step 3: Install Backend Dependencies

1. Open **Terminal** in PyCharm (bottom panel, or `Alt+F12`)
2. Navigate to backend:
   ```bash
   cd backend
   ```
3. Activate virtual environment (if not auto-activated):
   ```bash
   # Windows
   venv\Scripts\activate
   
   # Mac/Linux
   source venv/bin/activate
   ```
4. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

## Step 4: Set Up Database

### Option A: Using Docker (Recommended)

1. Open terminal in PyCharm
2. Run:
   ```bash
   docker-compose up db -d
   ```
   This starts only the PostgreSQL database.

### Option B: Local PostgreSQL

1. Install PostgreSQL
2. Create database:
   ```sql
   CREATE DATABASE avrasdb;
   CREATE USER avras_user WITH PASSWORD 'avras_pass';
   GRANT ALL PRIVILEGES ON DATABASE avrasdb TO avras_user;
   ```

## Step 5: Configure Environment Variables

1. In PyCharm, right-click on `backend` folder
2. **New → File**
3. Name it `.env`
4. Add the following content:
   ```env
   DATABASE_URL=postgresql://avras_user:avras_pass@localhost:5432/avrasdb
   SECRET_KEY=your_super_secret_key_avras_2024
   JWT_SECRET_KEY=jwt_super_secret_key_avras_2024
   JWT_ACCESS_TOKEN_EXPIRES=3600
   ```

## Step 6: Train ML Model

1. In PyCharm, navigate to `backend/app/ml_model/train_model.py`
2. Right-click on the file
3. Select **Run 'train_model'**
4. Wait for training to complete (you should see "Model saved to..." message)

Alternatively, run in terminal:
```bash
cd backend
python -m app.ml_model.train_model
```

## Step 7: Configure Backend Run Configuration

1. **Run → Edit Configurations...**
2. Click **+** → **Python**
3. Configure:
   - **Name**: `AVRAS Backend`
   - **Script path**: `backend/run.py`
   - **Python interpreter**: Select your virtual environment
   - **Working directory**: `backend`
   - **Environment variables**: (optional, if .env not working)
     ```
     DATABASE_URL=postgresql://avras_user:avras_pass@localhost:5432/avrasdb
     SECRET_KEY=your_super_secret_key_avras_2024
     JWT_SECRET_KEY=jwt_super_secret_key_avras_2024
     ```
4. Click **OK**

## Step 8: Run Backend

1. Select **AVRAS Backend** from the run configuration dropdown (top right)
2. Click **Run** (green play button) or press `Shift+F10`
3. Backend should start on http://localhost:5000
4. Verify: Open http://localhost:5000/api/health in browser

## Step 9: Set Up Frontend

1. Open a **new terminal** in PyCharm (or use external terminal)
2. Navigate to frontend:
   ```bash
   cd frontend
   ```
3. Install dependencies:
   ```bash
   npm install
   ```
4. Start development server:
   ```bash
   npm start
   ```
5. Frontend will open automatically at http://localhost:3000

## Step 10: Verify Installation

1. **Backend Health Check:**
   - Open http://localhost:5000/api/health
   - Should return: `{"status": "healthy", "message": "AVRAS Backend Running"}`

2. **Frontend:**
   - Open http://localhost:3000
   - You should see the AVRAS dashboard

3. **Test Registration:**
   - Go to "Register Vendor" tab
   - Fill in the form and submit
   - Check "Vendors" tab to see the registered vendor with risk score

## Alternative: Docker Setup (Easier)

If you prefer using Docker:

1. **Open terminal in PyCharm**
2. **Run:**
   ```bash
   docker-compose up --build
   ```
3. **Access:**
   - Frontend: http://localhost:3000
   - Backend: http://localhost:5000

## Troubleshooting

### Python Interpreter Not Found
- **Solution**: Go to Settings → Project → Python Interpreter and add interpreter

### Module Not Found Errors
- **Solution**: Ensure virtual environment is activated and dependencies are installed
- Run: `pip install -r backend/requirements.txt`

### Database Connection Error
- **Solution**: 
  - Check PostgreSQL is running
  - Verify DATABASE_URL in `.env` file
  - Check database credentials

### ML Model Not Found
- **Solution**: Run `train_model.py` first (Step 6)

### Port Already in Use
- **Solution**: 
  - Change port in `run.py` (line with `app.run(port=5001)`)
  - Or stop the process using the port

### Frontend Not Connecting to Backend
- **Solution**: 
  - Check backend is running
  - Verify API URL in `frontend/src/services/api.js`
  - Check CORS settings in `backend/run.py`

## Debugging in PyCharm

1. **Set Breakpoints**: Click left margin in code editor
2. **Debug Configuration**: 
   - Run → Edit Configurations
   - Select your backend configuration
   - Click Debug (bug icon) instead of Run
3. **Inspect Variables**: Hover over variables or use Debug panel

## Useful PyCharm Features

- **Database Tool Window**: View → Tool Windows → Database
  - Add PostgreSQL connection to inspect database
- **HTTP Client**: Create `.http` files to test API endpoints
- **Terminal**: Multiple terminal tabs for backend/frontend
- **Version Control**: Built-in Git support

## Next Steps

1. Register some vendors
2. Test access control decisions
3. View audit logs
4. Explore the codebase

---

**Happy Coding! 🚀**


