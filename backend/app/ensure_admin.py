from app.models import db, Admin
from werkzeug.security import generate_password_hash

def ensure_admin_exists():
    """
    Checks if the default admin exists. If not, creates it.
    This ensures Admin access is always available on startup.
    """
    try:
        admin = Admin.query.filter_by(username='admin').first()
        if not admin:
            print(">>> [System] Default Admin not found. Creating 'admin'...")
            hashed_pw = generate_password_hash("admin123")
            new_admin = Admin(username='admin', password_hash=hashed_pw, role='admin')
            db.session.add(new_admin)
            db.session.commit()
            print(">>> [System] Admin 'admin' created successfully (Password: admin123).")
        else:
            print(">>> [System] Admin 'admin' exists.")
            
    except Exception as e:
        print(f">>> [System] Error ensuring admin existence: {e}")
        # In case of table missing error, it might be handled by init_db later, 
        # but usually tables are created before this is called.
