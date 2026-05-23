from datetime import datetime, time
from app.models import RiskScore, Vendor, db

class CBACEngine:
    def __init__(self):
        self.rules = self._initialize_rules()
    
    def _initialize_rules(self):
        return {
            'working_hours': {'start': time(9, 0), 'end': time(18, 0)},
            'max_requests_per_hour': 100,
            'sensitive_actions': ['delete', 'admin_access', 'financial_transfer']
        }
    
    def evaluate_access(self, vendor_id, action, ip_address, request_count):
        """Evaluate access decision based on context"""
        
        # Check for Admin Overrides
        vendor = Vendor.query.get(vendor_id)
        if vendor and vendor.access_overrides:
            overrides = vendor.access_overrides
            if action in overrides:
                if overrides[action] == 'allow':
                    return {
                        "decision": "allowed",
                        "reason": "Admin granted explicit access",
                        "risk_score": 0.0
                    }
                elif overrides[action] == 'deny':
                    return {
                        "decision": "denied",
                        "reason": "Admin explicitly denied access",
                        "risk_score": 1.0
                    }

        # Get latest risk score
        latest_risk = RiskScore.query.filter_by(vendor_id=vendor_id)\
            .order_by(RiskScore.created_at.desc()).first()
        
        if not latest_risk:
            return {"decision": "deny", "reason": "No risk assessment available"}
        
        risk_score = latest_risk.score
        decision = "allow"
        reasons = []
        
        # Rule 1: Risk score based decision
        if risk_score > 0.85:
            decision = "deny"
            reasons.append(f"High risk score: {risk_score:.2f}")
        elif risk_score > 0.7:
            decision = "review"
            reasons.append(f"Medium-high risk score: {risk_score:.2f}")
        
        # Rule 2: Working hours restriction for high risk
        if risk_score > 0.6 and not self._is_working_hours():
            decision = "review"
            reasons.append("Outside working hours for medium+ risk vendor")
        
        # Rule 3: Request rate limiting
        if request_count > self.rules['max_requests_per_hour']:
            decision = "deny"
            reasons.append(f"Too many requests: {request_count}")
        
        # Rule 4: Sensitive action restrictions
        if action in self.rules['sensitive_actions'] and risk_score > 0.4:
            decision = "review"
            reasons.append(f"Sensitive action '{action}' requires review")
        
        # Rule 5: Geographic risk (simple IP check)
        if self._is_suspicious_ip(ip_address):
            if decision == "allow":
                decision = "review"
            reasons.append("Suspicious IP address pattern")
        
        return {
            "decision": decision,
            "reason": "; ".join(reasons) if reasons else "All checks passed",
            "risk_score": risk_score
        }
    
    def _is_working_hours(self):
        now = datetime.now().time()
        return self.rules['working_hours']['start'] <= now <= self.rules['working_hours']['end']
    
    def _is_suspicious_ip(self, ip_address):
        # Simple check for private/local IPs (extend with IP reputation service)
        suspicious_patterns = ['192.168.', '10.', '127.0.0.1', '172.16.']
        return any(ip_address.startswith(pattern) for pattern in suspicious_patterns)

# Global CBAC instance
cbac_engine = CBACEngine()


