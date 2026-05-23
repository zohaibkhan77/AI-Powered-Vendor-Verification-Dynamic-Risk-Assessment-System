import os
from datetime import datetime, timedelta
from app.models import db, VendorRiskHistory, Vendor, RiskScore
from run import app

def seed_dummy_risk_data(vendor_id, days=10):
    with app.app_context():
        # Check if vendor exists
        vendor = Vendor.query.get(vendor_id)
        if not vendor:
            print(f"Vendor with ID {vendor_id} not found.")
            return

        print(f"Seeding risk history for {vendor.name} (ID: {vendor_id})...")

        # Clear existing history for this vendor if you want a clean graph
        # VendorRiskHistory.query.filter_by(vendor_id=str(vendor_id)).delete()

        base_date = datetime.utcnow() - timedelta(days=days)
        
        # Some dummy scores to show a trend
        # Let's make it look like it's fluctuating/improving
        dummy_scores = [0.75, 0.72, 0.80, 0.65, 0.60, 0.58, 0.55, 0.52, 0.50, 0.49]
        
        for i in range(days):
            date = base_date + timedelta(days=i)
            score = dummy_scores[i] if i < len(dummy_scores) else 0.5
            
            level = "low"
            if score > 0.8: level = "critical"
            elif score > 0.6: level = "high"
            elif score > 0.3: level = "medium"

            history_entry = VendorRiskHistory(
                vendor_id=str(vendor_id),
                risk_score=score,
                risk_level=level,
                created_at=date
            )
            db.session.add(history_entry)
            
            # Also add to RiskScore to keep them in sync if needed
            risk_score_entry = RiskScore(
                vendor_id=vendor_id,
                score=score,
                features_used={"seed_type": "dummy_data"}
            )
            risk_score_entry.created_at = date
            db.session.add(risk_score_entry)

        db.session.commit()
        print(f"Successfully added {days} days of risk history.")

if __name__ == "__main__":
    seed_dummy_risk_data(10)
    with app.app_context():
        count = VendorRiskHistory.query.filter_by(vendor_id="10").count()
        # Use open().write() to be absolutely sure we capture it
        with open("seed_result.txt", "w") as f:
            f.write(f"Vendor 10 History Count: {count}\n")
