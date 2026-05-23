import sys
import os

# Add current directory to path
sys.path.append(os.getcwd())

from app import create_app, db
from app.models import LogEntry

app = create_app()

def simulate_attack():
    with app.app_context():
        # 1. Get the most recent log
        latest_log = LogEntry.query.order_by(LogEntry.timestamp.desc()).first()
        
        if not latest_log:
            print("No logs found to tamper with!")
            return

        print(f"--- ATTACK SIMULATION STARTED ---")
        print(f"Targeting Log ID: {latest_log.id}")
        print(f"Original Details: {latest_log.details}")
        
        # 2. The "Hack": Change the details
        # We act like a hacker changing the database directly
        latest_log.details = latest_log.details + " (TAMPERED)"
        
        # 3. Save WITHOUT updating the hash
        # Ideally, the app updates the hash automatically, but here we are simulating 
        # a direct DB write that bypasses the hash logic, or simply changing data 
        # so the EXISTING hash no longer matches the NEW data.
        db.session.commit()
        
        print(f"✅ ATTACK SUCCESSFUL: Database record modified.")
        print(f"New Details: {latest_log.details}")
        print(f"The stored hash is now INVALID because it matches the OLD data.")
        print(f"Go to your Audit Log Dashboard and click Refresh to see the error!")

if __name__ == "__main__":
    simulate_attack()
