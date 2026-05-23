import sys
import os

# Add current directory to path
sys.path.append(os.getcwd())

from flask import Flask
from app.models import db, Admin
from werkzeug.security import generate_password_hash
from app.database import get_database_url

app = Flask(__name__)
app.config['SQLALCHEMY_DATABASE_URI'] = get_database_url()
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db.init_app(app)

def reset_admin():
    with app.app_context():
        print(f"Connecting to database: {app.config['SQLALCHEMY_DATABASE_URI']}")
        try:
            # Ensure tables exist (just in case)
            db.create_all()
            
            admin = Admin.query.filter_by(username='admin').first()
            if admin:
                print(f"Found Admin user: {admin.username} (ID: {admin.id})")
                new_hash = generate_password_hash("admin123")
                admin.password_hash = new_hash
                db.session.commit()
                print("\nSUCCESS: Admin password has been reset to: admin123")
            else:
                print("Admin user NOT found. Creating new admin user...")
                new_hash = generate_password_hash("admin123")
                admin = Admin(username='admin', password_hash=new_hash, role='admin')
                db.session.add(admin)
                db.session.commit()
                print("\nSUCCESS: New Admin created with username: 'admin' and password: 'admin123'")
                
        except Exception as e:
            print(f"\nERROR: Could not reset admin password. Details: {e}")
            print("Make sure your PostgreSQL database is running and accessible.")

if __name__ == "__main__":
    reset_admin()
