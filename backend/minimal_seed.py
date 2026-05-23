import os
from datetime import datetime, timedelta
from flask_sqlalchemy import SQLAlchemy
from flask import Flask

# Minimal setup
app = Flask(__name__)
app.config['SQLALCHEMY_DATABASE_URI'] = os.getenv('DATABASE_URL', 'postgresql://avras_user:avras_pass@localhost:5432/avrasdb')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
db = SQLAlchemy(app)

class VendorRiskHistory(db.Model):
    __tablename__ = 'vendor_risk_history'
    id = db.Column(db.Integer, primary_key=True)
    vendor_id = db.Column(db.String(50), nullable=False)
    risk_score = db.Column(db.Float, nullable=False)
    risk_level = db.Column(db.String(20))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

def seed():
    with app.app_context():
        vendor_id = "10"
        print(f"Seeding for vendor {vendor_id}")
        
        # Clear previous history for ID 10 to have a clean graph
        VendorRiskHistory.query.filter_by(vendor_id=vendor_id).delete()
        
        base_date = datetime.utcnow() - timedelta(days=10)
        dummy_scores = [0.75, 0.72, 0.80, 0.65, 0.60, 0.58, 0.55, 0.52, 0.50, 0.49]
        
        for i in range(10):
            date = base_date + timedelta(days=i)
            score = dummy_scores[i]
            level = "high" if score > 0.6 else "medium"
            
            h = VendorRiskHistory(
                vendor_id=vendor_id,
                risk_score=score,
                risk_level=level,
                created_at=date
            )
            db.session.add(h)
        
        db.session.commit()
        print("Done!")

if __name__ == "__main__":
    seed()
