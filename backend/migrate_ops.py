from app.models import db
from run import app

with app.app_context():
    try:
        db.create_all()
        print('Schema Updated: Operational tables created.')
    except Exception as e:
        print(f"Error: {e}")
