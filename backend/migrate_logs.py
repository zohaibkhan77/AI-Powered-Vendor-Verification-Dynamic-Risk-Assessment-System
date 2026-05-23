from app.models import db
from sqlalchemy import text
from run import app

with app.app_context():
    try:
        db.session.execute(text("ALTER TABLE log_entries ADD COLUMN IF NOT EXISTS geo_location VARCHAR(100) DEFAULT 'Unknown'"))
        db.session.execute(text("ALTER TABLE log_entries ADD COLUMN IF NOT EXISTS request_count INTEGER DEFAULT 1"))
        db.session.commit()
        print('Schema Updated Successfully')
    except Exception as e:
        print(f"Error: {e}")
        db.session.rollback()