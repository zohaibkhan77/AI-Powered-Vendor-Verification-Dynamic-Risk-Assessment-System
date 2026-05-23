import os
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from dotenv import load_dotenv

load_dotenv()

def get_database_url():
    return os.getenv('DATABASE_URL', 'postgresql://avras_user:avras_pass@localhost:5432/avrasdb')

def init_db(app):
    app.config['SQLALCHEMY_DATABASE_URI'] = get_database_url()
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
    
    from app.models import db
    db.init_app(app)
    
    with app.app_context():
        db.create_all()
        print("Database tables created successfully!")


