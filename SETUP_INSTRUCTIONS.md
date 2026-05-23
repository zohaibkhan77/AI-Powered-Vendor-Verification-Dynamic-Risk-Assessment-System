# Pakistan Dataset Integration - Setup Instructions

## 🚀 Quick Start

### Step 1: Process Datasets (REQUIRED FIRST STEP)

Before using any Pakistan verification features, you must process the datasets:

```bash
cd backend/app
python process_real_data.py
```

**This will:**
- Extract Tax Directory ZIP (2.74M records)
- Extract Yellow Pages ZIP (67k businesses)
- Process Startup Census CSV
- Create optimized lookup tables in `data/processed/`

**Expected Time:** 10-30 minutes depending on your system
**Required:** ~2-4GB RAM, ~1GB disk space

### Step 2: Install Dependencies

```bash
cd backend
pip install -r requirements.txt
```

New dependencies added:
- `openpyxl>=3.0.0` - For Excel file processing
- `tqdm>=4.64.0` - For progress bars

### Step 3: Update Database Schema

The database will auto-update when you restart the Flask app, or run:

```bash
cd backend
python migrate_database.py
```

### Step 4: Start Backend

```bash
cd backend
python run.py
```

### Step 5: Start Frontend

```bash
cd frontend
npm install  # If not already done
npm start
```

## ✅ Verification

### Test API Endpoints

1. **Get Statistics:**
```bash
curl http://localhost:5000/api/pakistan-verification-stats
```

2. **Get Cities:**
```bash
curl http://localhost:5000/api/pakistan-cities
```

3. **Get Sectors:**
```bash
curl http://localhost:5000/api/pakistan-sectors
```

4. **Verify NTN:**
```bash
curl -X POST http://localhost:5000/api/verify-pakistan-ntn \
  -H "Content-Type: application/json" \
  -d '{"ntn": "1234567-1", "business_name": "Test Company"}'
```

## 📋 What's Been Added

### Backend (5 new modules)
- ✅ `process_real_data.py` - Data processing pipeline
- ✅ `ntn_verification_engine.py` - NTN verification
- ✅ `business_verifier.py` - Business verification
- ✅ `sector_risk_scorer.py` - Sector risk analysis
- ✅ `pakistan_verification_system.py` - Complete system

### Frontend (4 new components)
- ✅ `PakistanNTNVerification.js` - NTN verification form
- ✅ `BusinessVerification.js` - Business lookup
- ✅ `SectorRiskDashboard.js` - Sector risk analysis
- ✅ `CompleteVerificationReport.js` - Full report

### API Endpoints (7 new)
- ✅ `POST /api/verify-pakistan-ntn`
- ✅ `POST /api/verify-business`
- ✅ `POST /api/calculate-sector-risk`
- ✅ `POST /api/complete-vendor-verification`
- ✅ `GET /api/pakistan-verification-stats`
- ✅ `GET /api/pakistan-cities`
- ✅ `GET /api/pakistan-sectors`

### Database Updates
- ✅ Added `vendor_ntn`, `city`, `sector` fields to Vendor model
- ✅ Added `pakistan_verification_result` JSON field
- ✅ Added `sector_risk_score` field
- ✅ Created `VerificationHistory` model

## 🎯 Usage

### In Vendor Registration Form

1. Fill in basic vendor information
2. Enter NTN number (optional but recommended)
3. Select Pakistani city from dropdown
4. Select Pakistani sector from dropdown
5. Click "Verify NTN" to verify immediately
6. Click "Run Complete Verification" for full verification
7. View verification results before submitting

### Verification Features

- **NTN Verification:** Validates against 2.74M taxpayer records
- **Business Verification:** Checks against 67k business directory
- **Sector Risk:** Analyzes risk based on Pakistani sectors
- **Complete Verification:** Runs all checks and provides recommendations

## ⚠️ Important Notes

1. **First Run:** Must process datasets before verification works
2. **Data Location:** Datasets must be in project root directory
3. **Memory:** Processing requires sufficient RAM (2-4GB recommended)
4. **Performance:** First load of lookup tables takes 5-10 seconds

## 🐛 Troubleshooting

### "NTN database not loaded"
- Run `python backend/app/process_real_data.py` first

### "Dataset not found"
- Ensure ZIP files are in project root
- Check file names match exactly

### Processing fails
- Check available disk space (need ~1GB)
- Ensure sufficient RAM
- Check file permissions

## 📊 Expected Results

After processing, you should see:
- `data/processed/ntn_lookup.pkl` (~500MB-1GB)
- `data/processed/business_lookup.pkl` (~50-100MB)
- `data/processed/sector_data.pkl` (~1-5MB)
- Metadata JSON files

All Pakistan verification features are now integrated! 🇵🇰


