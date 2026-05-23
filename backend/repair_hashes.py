from app.models import db, LogEntry
from run import app

with app.app_context():
    logs = LogEntry.query.order_by(LogEntry.timestamp.asc()).all()
    print(f"Found {len(logs)} logs to repair...")
    
    for i, log in enumerate(logs):
        # Update defaults if they are None (though DB default should handle it, SQLAlchemy object might need refresh)
        if not log.geo_location:
            log.geo_location = "Unknown"
        if log.request_count is None:
            log.request_count = 1
            
        # Re-link chain
        if i > 0:
            log.previous_hash = logs[i-1].current_hash
        else:
            log.previous_hash = "0" * 64
            
        # Re-calculate current hash with new fields
        log.current_hash = log.calculate_hash()
        
    db.session.commit()
    print("Logs repaired successfully with new schema fields.")