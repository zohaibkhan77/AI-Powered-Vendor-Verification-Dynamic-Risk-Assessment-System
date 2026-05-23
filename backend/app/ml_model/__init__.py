import joblib
import pandas as pd
import os

class RiskModel:
    def __init__(self):
        self.model = None
        self.feature_names = None
        self.load_model()
    
    def load_model(self):
        try:
            # Try multiple possible paths
            possible_paths = [
                'app/ml_model/model_artifacts/risk_model.joblib',
                './app/ml_model/model_artifacts/risk_model.joblib',
                os.path.join(os.path.dirname(__file__), 'model_artifacts/risk_model.joblib')
            ]
            
            model_path = None
            for path in possible_paths:
                if os.path.exists(path):
                    model_path = path
                    break
            
            if model_path:
                feature_path = model_path.replace('risk_model.joblib', 'feature_info.joblib')
                self.model = joblib.load(model_path)
                feature_info = joblib.load(feature_path)
                self.feature_names = feature_info['feature_names']
                print("Risk model loaded successfully!")
            else:
                print("Model not found. Please run train_model.py first.")
        except Exception as e:
            print(f"Error loading model: {e}")
    
    def predict_risk(self, vendor_data):
        if not self.model:
            return 0.5
        
        try:
            # Ensure feature names exist
            if not self.feature_names:
                self.feature_names = [
                    'years_in_business', 
                    'employee_count', 
                    'annual_revenue', 
                    'previous_breaches',
                    'kyc_status', 
                    'certification_count', 
                    'country_risk'
                ]
            
            # Prepare features with SAFE type conversion
            features = []
            for feature in self.feature_names:
                value = vendor_data.get(feature, 0)
                
                # DEBUG: Print what we're receiving
                print(f"DEBUG: Processing {feature} = {value} (type: {type(value)})")
                
                # Convert ANY input to float safely
                float_val = 0.0
                try:
                    # Handle None
                    if value is None:
                        float_val = 0.0
                    
                    # Handle boolean
                    elif isinstance(value, bool):
                        float_val = 1.0 if value else 0.0
                    
                    # Handle integers
                    elif isinstance(value, int):
                        float_val = float(value)
                    
                    # Handle floats
                    elif isinstance(value, float):
                        float_val = value
                    
                    # Handle strings (FROM FRONTEND)
                    elif isinstance(value, str):
                        # Remove any commas or spaces
                        cleaned = value.strip().replace(',', '')
                        
                        # Check if it's empty
                        if cleaned == '':
                            float_val = 0.0
                        
                        # Check if it's a number
                        elif cleaned.replace('.', '', 1).isdigit():
                            float_val = float(cleaned)
                        
                        # Check if it's boolean-like
                        elif cleaned.lower() in ['true', 'yes', '1']:
                            float_val = 1.0
                        elif cleaned.lower() in ['false', 'no', '0']:
                            float_val = 0.0
                        
                        # Default to 0
                        else:
                            float_val = 0.0
                    
                    # Handle any other type
                    else:
                        float_val = float(value) if value else 0.0
                        
                except Exception as e:
                    print(f"WARNING: Could not convert {feature}={value} to float: {e}")
                    float_val = 0.0
                
                features.append(float_val)
                print(f"DEBUG: {feature} converted to {float_val}")
            
            print(f"DEBUG: Final features array: {features}")
            
            # Create DataFrame for prediction
            X = pd.DataFrame([features], columns=self.feature_names)
            
            # Get probability of high risk
            probability = self.model.predict_proba(X)[0][1]
            
            # Add document verification factor
            document_penalty = 0.0
            doc_status = vendor_data.get('document_status', 'not_submitted')
            
            if doc_status == 'not_submitted':
                document_penalty = 0.25  # 25% higher risk if no documents
            elif doc_status == 'pending':
                document_penalty = 0.15  # 15% higher risk if pending verification
            elif doc_status == 'rejected':
                document_penalty = 0.3   # 30% higher risk if rejected
            elif doc_status == 'verified':
                document_penalty = -0.1  # 10% lower risk if verified
            
            # Adjust final score
            final_score = probability * (1 + document_penalty)
            result = min(max(final_score, 0.0), 1.0)  # Cap between 0 and 1
            
            print(f"✅ AI Risk Prediction Successful: {result}")
            return result
            
        except Exception as e:
            print(f"❌ Prediction error: {e}")
            import traceback
            traceback.print_exc()
            return 0.5

# Global model instance
risk_model = RiskModel()

