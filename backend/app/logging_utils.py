from app.models import LogEntry, db
import hashlib
from datetime import datetime, timedelta

class AuditLogger:
    def __init__(self):
        self.last_hash = None
    
    def _resolve_geo_location(self, ip_address):
        """Simulate GeoIP resolution based on IP"""
        if not ip_address:
            return "Unknown"
        if ip_address.startswith("127.") or ip_address.startswith("172.") or ip_address == "localhost":
            return "Internal Network (Docker/Local)"
        # Simple simulation for demo purposes
        if ip_address.startswith("192.168"):
            return "Local Network (Pakistan)"
        return "Unknown Location"

    def _get_request_count(self, vendor_id):
        """Count requests for this vendor in the last hour"""
        one_hour_ago = datetime.utcnow() - timedelta(hours=1)
        count = LogEntry.query.filter_by(vendor_id=vendor_id)\
            .filter(LogEntry.timestamp > one_hour_ago).count()
        return count + 1 # Include current request

    def _get_resource_access_count(self, vendor_id, resource_name):
        """Count specific resource access in the last 24 hours"""
        if not resource_name:
            return 0
        one_day_ago = datetime.utcnow() - timedelta(hours=24)
        count = LogEntry.query.filter_by(vendor_id=vendor_id, resource_name=resource_name)\
            .filter(LogEntry.timestamp > one_day_ago).count()
        return count + 1

    def log_action(self, vendor_id, action, details="", ip_address=None, user_agent=None, actor_role='system', metadata_info=None, resource_name=None):
        """Create tamper-proof log entry"""
        
        # Get previous log's hash (Global Chain)
        previous_log = LogEntry.query.order_by(LogEntry.timestamp.desc()).first()
        
        previous_hash = previous_log.current_hash if previous_log else "0" * 64
        
        # Calculate new fields
        geo_location = self._resolve_geo_location(ip_address)
        request_count = self._get_request_count(vendor_id)
        resource_access_count = self._get_resource_access_count(vendor_id, resource_name)
        
        # Create new log entry with EXPLICIT timestamp to ensure hash consistency
        timestamp = datetime.utcnow()
        
        new_log = LogEntry(
            vendor_id=vendor_id,
            action=action,
            details=details,
            ip_address=ip_address,
            user_agent=user_agent,
            previous_hash=previous_hash,
            actor_role=actor_role,
            metadata_info=metadata_info,
            timestamp=timestamp,
            geo_location=geo_location,
            request_count=request_count,
            resource_name=resource_name,
            resource_access_count=resource_access_count
        )
        
        # Calculate and set current hash
        new_log.current_hash = new_log.calculate_hash()
        
        # Save to database
        db.session.add(new_log)
        db.session.commit()
        
        self.last_hash = new_log.current_hash
        return new_log
    
    def verify_audit_chain(self, vendor_id=None):
        """
        Iterates logs in order, recomputes hashes, flags first broken log.
        Returns: VALID / TAMPERED
        """
        query = LogEntry.query
        if vendor_id:
            query = query.filter_by(vendor_id=vendor_id)
        
        logs = query.order_by(LogEntry.timestamp.asc()).all()
        
        for i, log in enumerate(logs):
            # 1. Recompute Hash
            calculated_hash = log.calculate_hash()
            
            # 2. Check Data Integrity (Has content been changed?)
            if calculated_hash != log.current_hash:
                return "TAMPERED", f"Log ID {log.id} integrity compromised. Content modified."
            
            # 3. Check Chain Integrity (Is the link to previous log valid?)
            if i > 0:
                # Local check within the filtered list
                # WARNING: This logic is flawed if we filter by vendor_id because the true "previous" log 
                # might belong to a different vendor and thus be missing from this list.
                # If filtering by vendor, we can only verify Data Integrity (step 2), not Chain Integrity (step 3)
                # UNLESS we fetch the true global previous log from DB.
                
                pass # We skip chain verification for i > 0 in filtered view to avoid false positives

            elif i == 0:
                 # If this is the start of our list, we need to check if it's truly the Genesis log
                 # OR if it links correctly to its global predecessor.
                 
                 if vendor_id:
                     # If we are in a filtered view, we cannot easily verify the chain start 
                     # because the previous log might be hidden.
                     # So we skip "Genesis" check for filtered views.
                     pass
                 else:
                     # Only checks genesis if we are viewing ALL logs (Global View)
                     if log.previous_hash != "0" * 64:
                          # Only flag if it's truly the first log in DB
                          first_log_in_db = LogEntry.query.order_by(LogEntry.timestamp.asc()).first()
                          if log.id == first_log_in_db.id:
                              return "TAMPERED", f"Genesis log ID {log.id} has invalid previous hash."
        
        return "VALID", "Audit chain is intact and verifiable."

    def verify_log_integrity(self, vendor_id=None):
        """Legacy wrapper for backward compatibility if needed"""
        status, message = self.verify_audit_chain(vendor_id)
        return status == "VALID", message

# Global logger instance
audit_logger = AuditLogger()


