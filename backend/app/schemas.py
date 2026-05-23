from pydantic import BaseModel
from typing import Optional, Dict, Any
from datetime import datetime

class VendorCreate(BaseModel):
    name: str
    email: str
    company: str
    category: str
    country: str
    kyc_status: bool = False
    certifications: Dict[str, str] = {}
    years_in_business: int
    employee_count: int
    annual_revenue: float
    previous_breaches: int = 0

class VendorResponse(BaseModel):
    id: int
    name: str
    email: str
    company: str
    category: str
    risk_score: Optional[float] = None
    risk_level: Optional[str] = None
    registration_date: datetime

class RiskAssessmentRequest(BaseModel):
    vendor_id: int
    features: Dict[str, Any]

class AccessDecisionRequest(BaseModel):
    vendor_id: int
    action: str
    ip_address: str
    request_count: int = 0

class AccessDecisionResponse(BaseModel):
    decision: str  # allow, deny, review
    reason: str
    risk_score: float


