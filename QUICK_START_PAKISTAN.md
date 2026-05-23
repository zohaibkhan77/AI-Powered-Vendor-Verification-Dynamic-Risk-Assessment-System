# 🇵🇰 Quick Start - Pakistan Verification

## ⚡ 3-Step Setup

### Step 1: Process Datasets (5-10 minutes)

```bash
cd backend/app
python process_real_data.py
```

**Wait for:** "✅ Processed X records" messages

### Step 2: Install Dependencies

```bash
cd backend
pip install openpyxl tqdm
```

### Step 3: Start Application

**Backend:**
```bash
cd backend
python run.py
```

**Frontend:**
```bash
cd frontend
npm start
```

## 🎯 Using Pakistan Verification

### In Vendor Registration Form

1. **Enter NTN** (optional but recommended)
   - Format: `1234567-1` or `1234567`
   - Click "Verify NTN" button for instant verification

2. **Select City** from Pakistani cities dropdown
   - Loaded from Yellow Pages database

3. **Select Sector** from Pakistani sectors dropdown
   - Loaded from Yellow Pages database

4. **Run Complete Verification** (optional)
   - Click "Run Complete Verification" button
   - View comprehensive verification report
   - See risk scores and recommendations

5. **Submit Registration**
   - All verification data is saved automatically

## 📊 What Gets Verified

### NTN Verification
- ✅ Validates NTN format
- ✅ Checks against 2.74M taxpayer records
- ✅ Cross-checks business name
- ✅ Provides confidence score

### Business Verification
- ✅ Searches 67k business directory
- ✅ Fuzzy name matching
- ✅ City and sector filtering
- ✅ Returns business details

### Sector Risk Analysis
- ✅ Pakistani sector risk profiles
- ✅ Size-based risk adjustments
- ✅ Revenue validation
- ✅ Fraud pattern detection
- ✅ Required documents list

## 🔍 API Usage Examples

### Verify NTN
```javascript
const result = await pakistanAPI.verifyNTN('1234567-1', 'ABC Textiles');
// Returns: { verified: true, registered_name: "...", confidence: 0.85 }
```

### Verify Business
```javascript
const result = await pakistanAPI.verifyBusiness('ABC Textiles', 'Karachi', 'Textile');
// Returns: { verified: true, business_name: "...", city: "Karachi" }
```

### Complete Verification
```javascript
const result = await pakistanAPI.completeVerification({
  ntn: '1234567-1',
  name: 'ABC Textiles',
  city: 'Karachi',
  sector: 'Textile',
  employee_count: 150,
  annual_revenue: 5000000
});
// Returns: Complete verification report with all checks
```

## ✅ Verification Statuses

- **verified** - All checks passed, low risk
- **pending_review** - Some checks passed, medium risk
- **requires_attention** - Issues found, high risk

## 🎨 UI Features

- 🇵🇰 Pakistan flag indicators
- Real-time NTN verification
- City/Sector dropdowns with 67k+ options
- Color-coded risk indicators
- Detailed verification reports
- Confidence scores

## 📝 Notes

- First dataset processing takes 10-30 minutes
- Verification works immediately after processing
- All data stored in `data/processed/` directory
- Verification history saved in database

## 🆘 Troubleshooting

**"Database not loaded"** → Run `process_real_data.py` first

**"Cities/Sectors not loading"** → Check API endpoint `/api/pakistan-cities`

**"Verification slow"** → Normal on first load (5-10 seconds)

All set! Start verifying Pakistani businesses! 🇵🇰


