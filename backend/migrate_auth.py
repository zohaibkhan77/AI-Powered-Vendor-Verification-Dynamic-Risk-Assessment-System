from app.models import db, Admin
from sqlalchemy import text
from run import app
from werkzeug.security import generate_password_hash

with app.app_context():
    try:
        # 1. Update Vendor Table
        print("Updating Vendor table schema...")
        try:
            db.session.execute(text("ALTER TABLE vendors ADD COLUMN IF NOT EXISTS password_hash VARCHAR(256)"))
            db.session.execute(text("ALTER TABLE vendors ADD COLUMN IF NOT EXISTS role VARCHAR(20) DEFAULT 'vendor'"))
        except Exception as e:
            print(f"Note on Vendor Alter: {e}")

        # 2. Create Admin Table (if using create_all, it might skip existing tables, but will create new ones)
        print("Creating Admin table...")
        db.create_all() 
        
        # 3. Create Default Admin
        if not Admin.query.filter_by(username='admin').first():
            hashed_pw = generate_password_hash('admin123')
            admin = Admin(username='admin', password_hash=hashed_pw, role='admin')
            db.session.add(admin)
            print(">>> Default Admin Created: Username='admin', Password='admin123'")
        else:
            print(">>> Admin 'admin' already exists.")
            
        db.session.commit()
        print('Authentication System Ready.')
    except Exception as e:
        print(f"Migration Error: {e}")
        db.session.rollback()