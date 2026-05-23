from app.models import db, Vendor, Admin
from run import app
from werkzeug.security import generate_password_hash

with app.app_context():
    email = "smzohaibkhan@gmail.com"
    vendor = Vendor.query.filter_by(email=email).first()
    
    if vendor:
        print(f"Vendor found: {vendor.name} ({vendor.email})")
        # Set password
        vendor.password_hash = generate_password_hash("123456")
        vendor.role = 'vendor'
        db.session.commit()
        print(f"Password for {email} set to '123456'")
    else:
        print(f"Vendor {email} not found. Creating it...")
        # Create if not exists
        vendor = Vendor(
            name="Zohaib Vendor",
            email=email,
            password_hash=generate_password_hash("123456"),
            role='vendor',
            category="IT",
            company="Zohaib Tech"
        )
        db.session.add(vendor)
        db.session.commit()
        print(f"Created vendor {email} with password '123456'")

    # Check Admin
    admin = Admin.query.filter_by(username='admin').first()
    if admin:
        # Reset admin password just in case
        admin.password_hash = generate_password_hash("admin123")
        db.session.commit()
        print("Admin 'admin' password verified as 'admin123'")
    else:
        print("Admin 'admin' not found (should have been created).")
