from app.models import db
from sqlalchemy import text
from run import app

with app.app_context():
    try:
        db.session.execute(text("ALTER TABLE log_entries ADD COLUMN IF NOT EXISTS resource_name VARCHAR(100)"))
        db.session.execute(text("ALTER TABLE log_entries ADD COLUMN IF NOT EXISTS resource_access_count INTEGER DEFAULT 0"))
        db.session.commit()
        print('Schema Updated Successfully with Resource Tracking')
    except Exception as e:
        print(f"Error: {e}")
        db.session.rollback()