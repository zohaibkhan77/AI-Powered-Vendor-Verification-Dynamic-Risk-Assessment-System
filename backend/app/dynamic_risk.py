from datetime import datetime, time

class DynamicRiskEngine:
    def calculate_dynamic_risk(self, current_score, context):
        """
        Adjusts risk score based on real-time context from audit logs.
        Context: { 'ip_address', 'geo_location', 'request_count' }
        """
        new_score = float(current_score)
        reasons = []

        # 1. Access Count Risk (Frequency)
        req_count = context.get('request_count', 0)
        if req_count > 100:
            new_score += 0.2
            reasons.append(f"High request frequency ({req_count}/hr)")
        elif req_count > 50:
            new_score += 0.1
            reasons.append(f"Elevated request frequency ({req_count}/hr)")

        # 2. Time-based Risk (Outside Working Hours)
        current_time = datetime.utcnow().time() # Using UTC for consistency
        start_time = time(4, 0)  # 9 AM Pakistan (UTC+5) is 4 AM UTC
        end_time = time(13, 0)   # 6 PM Pakistan (UTC+5) is 1 PM UTC
        
        # Simple check: if outside 9-6 PKT (approx)
        if not (start_time <= current_time <= end_time):
            new_score += 0.05
            reasons.append("Access outside working hours")

        # 3. Location/IP Risk
        # If IP is local/internal, we trust it more. If external, slight bump.
        ip = context.get('ip_address', '')
        if ip and not (ip.startswith('127.') or ip.startswith('172.') or ip.startswith('192.168.')):
             new_score += 0.1
             reasons.append("External IP access")
        
        # Cap score
        new_score = min(1.0, max(0.0, new_score))
        
        return new_score, reasons

dynamic_risk_engine = DynamicRiskEngine()