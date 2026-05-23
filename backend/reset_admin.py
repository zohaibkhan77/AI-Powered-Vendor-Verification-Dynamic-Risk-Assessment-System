from app.models import db, Admin
from run import app
from werkzeug.security import generate_password_hash, check_password_hash

with app.app_context():
    admin = Admin.query.filter_by(username='admin').first()
    if admin:
        print(f"Found Admin: {admin.username}, ID: {admin.id}")
        new_hash = generate_password_hash("admin123")
        admin.password_hash = new_hash
        db.session.commit()
        print("Admin password reset to: admin123")
        
        # Verify immediately
        if check_password_hash(admin.password_hash, "admin123"):
             print("Verification: Password hash matches 'admin123'.")
        else:
             print("Verification: FAILED.")
    else:
        print("Admin user NOT found. Creating...")
        new_hash = generate_password_hash("admin123")
        admin = Admin(username='admin', password_hash=new_hash, role='admin')
        db.session.add(admin)
        db.session.commit()
        print("Admin created with password: admin123")
