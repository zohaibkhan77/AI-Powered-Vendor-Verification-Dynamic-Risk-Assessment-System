"""
Database Migration Script
Adds document verification fields to existing Vendor table
Run this once to update existing database schema
"""
import os
from app.database import get_database_url
from sqlalchemy import create_engine, text

def migrate_database():
    """Add document fields to vendors table if they don't exist"""
    db_url = get_database_url()
    engine = create_engine(db_url)
    
    with engine.connect() as conn:
        # Check if columns exist and add them if they don't
        try:
            # Check if document_status column exists
            result = conn.execute(text("""
                SELECT column_name 
                FROM information_schema.columns 
                WHERE table_name='vendors' AND column_name='document_status'
            """))
            
            if result.fetchone() is None:
                print("Adding document_status column...")
                conn.execute(text("""
                    ALTER TABLE vendors 
                    ADD COLUMN document_status VARCHAR(20) DEFAULT 'pending'
                """))
                conn.commit()
                print("✓ Added document_status column")
            else:
                print("✓ document_status column already exists")
            
            # Check if document_paths column exists
            result = conn.execute(text("""
                SELECT column_name 
                FROM information_schema.columns 
                WHERE table_name='vendors' AND column_name='document_paths'
            """))
            
            if result.fetchone() is None:
                print("Adding document_paths column...")
                conn.execute(text("""
                    ALTER TABLE vendors 
                    ADD COLUMN document_paths JSON
                """))
                conn.commit()
                print("✓ Added document_paths column")
            else:
                print("✓ document_paths column already exists")
            
            # Check if verification_notes column exists
            result = conn.execute(text("""
                SELECT column_name 
                FROM information_schema.columns 
                WHERE table_name='vendors' AND column_name='verification_notes'
            """))
            
            if result.fetchone() is None:
                print("Adding verification_notes column...")
                conn.execute(text("""
                    ALTER TABLE vendors 
                    ADD COLUMN verification_notes TEXT
                """))
                conn.commit()
                print("✓ Added verification_notes column")
            else:
                print("✓ verification_notes column already exists")
            
            # Check if verified_by column exists
            result = conn.execute(text("""
                SELECT column_name 
                FROM information_schema.columns 
                WHERE table_name='vendors' AND column_name='verified_by'
            """))
            
            if result.fetchone() is None:
                print("Adding verified_by column...")
                conn.execute(text("""
                    ALTER TABLE vendors 
                    ADD COLUMN verified_by VARCHAR(100)
                """))
                conn.commit()
                print("✓ Added verified_by column")
            else:
                print("✓ verified_by column already exists")
            
            # Check if verification_date column exists
            result = conn.execute(text("""
                SELECT column_name 
                FROM information_schema.columns 
                WHERE table_name='vendors' AND column_name='verification_date'
            """))
            
            if result.fetchone() is None:
                print("Adding verification_date column...")
                conn.execute(text("""
                    ALTER TABLE vendors 
                    ADD COLUMN verification_date TIMESTAMP
                """))
                conn.commit()
                print("✓ Added verification_date column")
            else:
                print("✓ verification_date column already exists")

            # Check if access_overrides column exists
            result = conn.execute(text("""
                SELECT column_name 
                FROM information_schema.columns 
                WHERE table_name='vendors' AND column_name='access_overrides'
            """))
            
            if result.fetchone() is None:
                print("Adding access_overrides column...")
                conn.execute(text("""
                    ALTER TABLE vendors 
                    ADD COLUMN access_overrides JSON
                """))
                conn.commit()
                print("✓ Added access_overrides column")
            else:
                print("✓ access_overrides column already exists")
                
        except Exception as e:
            print(f"Error during migration: {e}")
            
if __name__ == "__main__":
    migrate_database()



