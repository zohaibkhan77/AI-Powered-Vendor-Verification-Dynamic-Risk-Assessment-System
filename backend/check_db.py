from app.models import db, VendorRiskHistory
from run import app

with app.app_context():
    count = VendorRiskHistory.query.filter_by(vendor_id="10").count()
    print(f"Vendor 10 History Count: {count}")
    
    # Print the last 5 entries to see if dates are correct
    history = VendorRiskHistory.query.filter_by(vendor_id="10").order_by(VendorRiskHistory.created_at.desc()).limit(5).all()
    for h in history:
        print(f"Date: {h.created_at}, Score: {h.risk_score}")
