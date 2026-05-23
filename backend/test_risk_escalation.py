import requests
import time
import json

BASE_URL = "http://localhost:5000/api"

def print_step(step, msg):
    print(f"\n[Step {step}] {msg}")
    print("-" * 50)

def test_risk_escalation():
    # 1. Register a Medium Risk Vendor
    print_step(1, "Registering 'Textile Trader' (Medium Risk Profile)...")
    
    vendor_data = {
        "name": f"RiskTest_Vendor_{int(time.time())}", # Unique name
        "email": f"risk_{int(time.time())}@test.com",
        "password": "password123",
        "company": "Textile Traders Ltd",
        "category": "textile", # Medium risk sector
        "country": "Pakistan",
        "years_in_business": 1, # Low experience = higher base risk
        "employee_count": 5,
        "annual_revenue": 500000,
        "vendor_ntn": "1234567-8",
        "city": "Karachi"
    }
    
    try:
        res = requests.post(f"{BASE_URL}/register_vendor", json=vendor_data)
        if res.status_code != 201:
            print(f"Registration failed: {res.text}")
            return
            
        data = res.json()
        vendor_id = data['vendor_id']
        initial_score = data['risk_score']
        initial_level = data['risk_level']
        
        print(f"Vendor Registered: ID {vendor_id}")
        print(f"Initial Risk Score: {initial_score}")
        print(f"Initial Risk Level: {initial_level}")
        
        if initial_level != "medium":
            print("Note: Starting level is not Medium, but we will escalate it anyway.")

        # 2. Simulate Suspicious Behavior
        print_step(2, "Simulating Attack: High Frequency Access from External IP...")
        
        # We will fire 60 requests to trigger the >50 frequency threshold
        # We will use a fake External IP to trigger IP risk
        
        headers = {"Content-Type": "application/json"}
        payload = {
            "vendor_id": vendor_id,
            "action": "view_sensitive_document",
            "ip_address": "104.28.10.1" # External/Public IP simulation
        }
        
        for i in range(60):
            # Access decision endpoint calculates dynamic risk on every hit
            res = requests.post(f"{BASE_URL}/access_decision", json=payload)
            print(f"Request {i+1}/60 sent... Status: {res.status_code}")
            
        # 3. Verify New Risk Score
        print_step(3, "Verifying New Risk State...")
        
        res = requests.get(f"{BASE_URL}/vendors/{vendor_id}")
        updated_data = res.json()
        
        final_score = updated_data['risk_score']
        final_level = updated_data['risk_level']
        
        print(f"Final Risk Score: {final_score}")
        print(f"Final Risk Level: {final_level}")
        
        # Analysis
        score_diff = final_score - initial_score
        print("\n" + "="*30)
        print("RESULTS ANALYSIS")
        print("="*30)
        print(f"Risk Increase: +{score_diff:.2f}")
        
        if final_level == "high" or final_level == "critical":
            print("✅ SUCCESS: Vendor successfully escalated to High/Critical Risk.")
        else:
            print("❌ FAIL: Vendor did not reach High Risk threshold.")
            
    except Exception as e:
        print(f"Test failed with error: {e}")

if __name__ == "__main__":
    print("Ensure your backend is running on http://localhost:5000")
    time.sleep(1)
    test_risk_escalation()
