from app.models import db, Vendor, Admin
from run import app
from werkzeug.security import generate_password_hash

with app.app_context():
    # Ensure Admin exists
    admin = Admin.query.filter_by(username='admin').first()
    if not admin:
        print("Creating default admin...")
        admin = Admin(
            username='admin',
            password_hash=generate_password_hash("admin123"),
            role='admin'
        )
        db.session.add(admin)
        db.session.commit()
        print("Admin 'admin' created with password 'admin123'")
    else:
        print("Admin already exists.")
