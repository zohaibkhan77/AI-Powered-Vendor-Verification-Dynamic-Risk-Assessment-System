"""
Sector Risk Scorer
Pakistani business sector risk analysis
"""
import pickle
import os
from pathlib import Path
import logging

logger = logging.getLogger(__name__)

# Pakistani sector risk profiles
PAKISTANI_SECTOR_RISKS = {
    # High-risk sectors
    'textile': {'base_risk': 0.3, 'fraud_risk': 0.2, 'volatility': 0.3},
    'garments': {'base_risk': 0.3, 'fraud_risk': 0.2, 'volatility': 0.3},
    'trading': {'base_risk': 0.4, 'fraud_risk': 0.3, 'volatility': 0.4},
    'import': {'base_risk': 0.35, 'fraud_risk': 0.25, 'volatility': 0.35},
    'export': {'base_risk': 0.35, 'fraud_risk': 0.25, 'volatility': 0.35},
    
    # Medium-risk sectors
    'it': {'base_risk': 0.2, 'fraud_risk': 0.15, 'volatility': 0.25},
    'software': {'base_risk': 0.2, 'fraud_risk': 0.15, 'volatility': 0.25},
    'technology': {'base_risk': 0.2, 'fraud_risk': 0.15, 'volatility': 0.25},
    'pharmaceutical': {'base_risk': 0.25, 'fraud_risk': 0.2, 'volatility': 0.3},
    'pharma': {'base_risk': 0.25, 'fraud_risk': 0.2, 'volatility': 0.3},
    'manufacturing': {'base_risk': 0.3, 'fraud_risk': 0.2, 'volatility': 0.3},
    'construction': {'base_risk': 0.35, 'fraud_risk': 0.25, 'volatility': 0.4},
    
    # Lower-risk sectors
    'banking': {'base_risk': 0.15, 'fraud_risk': 0.1, 'volatility': 0.2},
    'finance': {'base_risk': 0.15, 'fraud_risk': 0.1, 'volatility': 0.2},
    'education': {'base_risk': 0.2, 'fraud_risk': 0.15, 'volatility': 0.2},
    'healthcare': {'base_risk': 0.2, 'fraud_risk': 0.15, 'volatility': 0.25},
    'agriculture': {'base_risk': 0.25, 'fraud_risk': 0.2, 'volatility': 0.3},
    'food': {'base_risk': 0.25, 'fraud_risk': 0.2, 'volatility': 0.3},
    'retail': {'base_risk': 0.3, 'fraud_risk': 0.2, 'volatility': 0.3},
    
    # Default
    'default': {'base_risk': 0.3, 'fraud_risk': 0.2, 'volatility': 0.3}
}

# Required documents by sector
REQUIRED_DOCUMENTS = {
    'textile': ['NTN', 'Business License', 'SECP Registration', 'Tax Certificate'],
    'garments': ['NTN', 'Business License', 'SECP Registration', 'Tax Certificate'],
    'trading': ['NTN', 'Business License', 'Import/Export License', 'Tax Certificate'],
    'it': ['NTN', 'Business License', 'SECP Registration', 'Tax Certificate'],
    'software': ['NTN', 'Business License', 'SECP Registration', 'Tax Certificate'],
    'pharmaceutical': ['NTN', 'Business License', 'SECP Registration', 'DRAP License', 'Tax Certificate'],
    'construction': ['NTP', 'Business License', 'SECP Registration', 'Contractor License', 'Tax Certificate'],
    'default': ['NTN', 'Business License', 'SECP Registration', 'Tax Certificate']
}

class SectorRiskScorer:
    def __init__(self):
        self.base_dir = Path(__file__).parent.parent.parent
        self.processed_dir = self.base_dir / "data" / "processed"
        self.sector_data = None
        self.loaded = False
        
    def load_data(self):
        """Load processed sector data from Startup Census"""
        if not self.loaded:
            try:
                sector_file = self.processed_dir / "sector_data.pkl"
                if sector_file.exists():
                    with open(sector_file, 'rb') as f:
                        self.sector_data = pickle.load(f)
                    self.loaded = True
            except Exception as e:
                logger.warning(f"Could not load sector data: {e}")
        
        return True
    
    def get_sector_risk(self, sector, employee_count=None, annual_revenue=None):
        """
        Calculate sector-specific risk score
        
        Args:
            sector: Business sector
            employee_count: Number of employees
            annual_revenue: Annual revenue
        
        Returns:
            dict with risk analysis
        """
        if not sector:
            sector = 'default'
        
        sector_lower = sector.lower().strip()
        
        # Find matching sector risk profile
        sector_profile = None
        for key, profile in PAKISTANI_SECTOR_RISKS.items():
            if key in sector_lower:
                sector_profile = profile
                break
        
        if not sector_profile:
            sector_profile = PAKISTANI_SECTOR_RISKS['default']
        
        base_risk = sector_profile['base_risk']
        fraud_risk = sector_profile['fraud_risk']
        volatility = sector_profile['volatility']
        
        # Adjust based on company size
        size_adjustment = 0.0
        
        if employee_count:
            if employee_count < 10:
                size_adjustment += 0.15  # Very small companies are riskier
            elif employee_count < 50:
                size_adjustment += 0.1
            elif employee_count > 500:
                size_adjustment -= 0.05  # Large companies are less risky
        
        if annual_revenue:
            if annual_revenue < 1000000:  # Less than 1M PKR
                size_adjustment += 0.1
            elif annual_revenue > 100000000:  # More than 100M PKR
                size_adjustment -= 0.05
        
        # Calculate final risk
        final_risk = base_risk + size_adjustment
        final_risk = max(0.0, min(1.0, final_risk))  # Clamp between 0 and 1
        
        # Fraud pattern detection
        fraud_indicators = []
        
        if employee_count and employee_count < 5 and annual_revenue and annual_revenue > 10000000:
            fraud_indicators.append('Suspicious: Very few employees but high revenue')
        
        if sector_lower in ['trading', 'import', 'export'] and not annual_revenue:
            fraud_indicators.append('Trading sector requires revenue verification')
        
        return {
            'sector': sector,
            'base_risk': base_risk,
            'fraud_risk': fraud_risk,
            'volatility': volatility,
            'size_adjustment': size_adjustment,
            'final_risk': final_risk,
            'fraud_indicators': fraud_indicators,
            'risk_level': self._get_risk_level(final_risk),
            'required_documents': self.get_required_documents(sector)
        }
    
    def get_required_documents(self, sector):
        """Get required documents for a sector"""
        if not sector:
            return REQUIRED_DOCUMENTS['default']
        
        sector_lower = sector.lower().strip()
        
        for key, docs in REQUIRED_DOCUMENTS.items():
            if key in sector_lower:
                return docs
        
        return REQUIRED_DOCUMENTS['default']
    
    def validate_revenue_range(self, sector, annual_revenue):
        """Validate if revenue is within expected range for sector"""
        if not annual_revenue or not sector:
            return True, None
        
        sector_lower = sector.lower().strip()
        
        # Expected revenue ranges by sector (in PKR)
        expected_ranges = {
            'textile': (500000, 5000000000),
            'it': (1000000, 1000000000),
            'software': (500000, 500000000),
            'pharmaceutical': (2000000, 2000000000),
            'trading': (1000000, 10000000000),
            'construction': (5000000, 5000000000),
            'retail': (500000, 500000000),
            'default': (100000, 1000000000)
        }
        
        for key, (min_rev, max_rev) in expected_ranges.items():
            if key in sector_lower:
                if min_rev <= annual_revenue <= max_rev:
                    return True, None
                elif annual_revenue < min_rev:
                    return False, f"Revenue seems low for {sector} sector (expected: {min_rev:,}+ PKR)"
                else:
                    return False, f"Revenue seems unusually high for {sector} sector (expected: {max_rev:,}- PKR)"
        
        return True, None
    
    def _get_risk_level(self, risk_score):
        """Convert risk score to risk level"""
        if risk_score <= 0.3:
            return 'low'
        elif risk_score <= 0.6:
            return 'medium'
        elif risk_score <= 0.8:
            return 'high'
        else:
            return 'critical'
    
    def get_sector_statistics(self):
        """Get sector statistics from Startup Census"""
        self.load_data()
        
        if self.sector_data:
            return {
                'sectors': list(self.sector_data.keys()),
                'total_sectors': len(self.sector_data),
                'source': 'Pakistan Startup Census'
            }
        
        return {
            'sectors': list(PAKISTANI_SECTOR_RISKS.keys()),
            'total_sectors': len(PAKISTANI_SECTOR_RISKS),
            'source': 'Default sector profiles'
        }

# Global instance
sector_scorer = SectorRiskScorer()


