import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, classification_report
import joblib
import os

def generate_synthetic_data(n_samples=1000):
    """Generate realistic synthetic vendor data for training"""
    np.random.seed(42)
    
    data = {
        'years_in_business': np.random.randint(1, 50, n_samples),
        'employee_count': np.random.randint(1, 10000, n_samples),
        'annual_revenue': np.random.exponential(1000000, n_samples),
        'previous_breaches': np.random.poisson(0.3, n_samples),
        'kyc_status': np.random.choice([0, 1], n_samples, p=[0.2, 0.8]),
        'certification_count': np.random.poisson(2, n_samples),
        'country_risk': np.random.choice([0.1, 0.3, 0.5, 0.7, 0.9], n_samples)  # Country risk factor
    }
    
    df = pd.DataFrame(data)
    
    # Calculate risk score based on features (this is our "ground truth")
    df['risk_score'] = (
        df['previous_breaches'] * 0.3 +
        (1 - df['kyc_status']) * 0.2 +
        df['country_risk'] * 0.2 +
        (df['employee_count'] < 10) * 0.1 +
        (df['years_in_business'] < 2) * 0.1 +
        (df['certification_count'] == 0) * 0.1
    )
    
    # Add some noise
    df['risk_score'] += np.random.normal(0, 0.1, n_samples)
    df['risk_score'] = np.clip(df['risk_score'], 0, 1)
    
    # Create binary classification target (high risk if score > 0.7)
    df['high_risk'] = (df['risk_score'] > 0.7).astype(int)
    
    return df

def train_risk_model():
    """Train the risk assessment model"""
    print("Generating synthetic training data...")
    df = generate_synthetic_data(2000)
    
    # Features for training
    feature_columns = [
        'years_in_business', 
        'employee_count', 
        'annual_revenue', 
        'previous_breaches',
        'kyc_status', 
        'certification_count', 
        'country_risk'
    ]
    
    X = df[feature_columns]
    y = df['high_risk']
    
    # Split data
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )
    
    # Train model
    print("Training Random Forest model...")
    model = RandomForestClassifier(
        n_estimators=100,
        max_depth=10,
        random_state=42
    )
    
    model.fit(X_train, y_train)
    
    # Evaluate
    y_pred = model.predict(X_test)
    accuracy = accuracy_score(y_test, y_pred)
    
    print(f"Model Accuracy: {accuracy:.4f}")
    print("Classification Report:")
    print(classification_report(y_test, y_pred))
    
    # Save model - try multiple paths
    import os
    base_dir = os.path.dirname(__file__)
    artifacts_dir = os.path.join(base_dir, 'model_artifacts')
    os.makedirs(artifacts_dir, exist_ok=True)
    
    model_path = os.path.join(artifacts_dir, 'risk_model.joblib')
    feature_path = os.path.join(artifacts_dir, 'feature_info.joblib')
    
    joblib.dump(model, model_path)
    
    # Save feature names
    feature_info = {
        'feature_names': feature_columns,
        'feature_importance': dict(zip(feature_columns, model.feature_importances_))
    }
    joblib.dump(feature_info, feature_path)
    
    print(f"Model saved to {model_path}")
    return model, accuracy

if __name__ == "__main__":
    train_risk_model()

