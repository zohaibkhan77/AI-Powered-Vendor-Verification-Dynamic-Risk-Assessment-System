from app.models import db
from sqlalchemy import text
from run import app

with app.app_context():
    try:
        # Alter the column to allow NULL values
        db.session.execute(text("ALTER TABLE log_entries ALTER COLUMN vendor_id DROP NOT NULL"))
        db.session.commit()
        print('Schema Updated: log_entries.vendor_id is now nullable.')
    except Exception as e:
        print(f"Error: {e}")
        db.session.rollback()