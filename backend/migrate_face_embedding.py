from app.models import db
from sqlalchemy import text
from run import app

with app.app_context():
    try:
        db.create_all() # This should create the new table
        print('Schema Updated: vendor_face_embeddings table created.')
    except Exception as e:
        print(f"Error: {e}")
