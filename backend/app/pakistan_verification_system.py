"""
Complete Pakistan Verification System
Orchestrates NTN, Business, and Sector verification
"""
from .ntn_verification_engine import ntn_engine
from .business_verifier import business_verifier
from .sector_risk_scorer import sector_scorer
import logging

logger = logging.getLogger(__name__)

class PakistanVerificationSystem:
    def __init__(self):
        self.ntn_engine = ntn_engine
        self.business_verifier = business_verifier
        self.sector_scorer = sector_scorer
        
    def complete_verification(self, vendor_data):
        """
        Complete vendor verification pipeline
        
        Args:
            vendor_data: dict with vendor information including:
                - ntn (optional)
                - name/company
                - city (optional)
                - sector (optional)
                - employee_count (optional)
                - annual_revenue (optional)
        
        Returns:
            dict with complete verification results
        """
        results = {
            'ntn_verification': None,
            'business_verification': None,
            'sector_risk': None,
            'overall_risk': 0.0,
            'recommendations': [],
            'verification_status': 'pending',
            'confidence': 0.0
        }
        
        # Step 1: NTN Verification
        ntn = vendor_data.get('ntn') or vendor_data.get('vendor_ntn')
        business_name = vendor_data.get('name') or vendor_data.get('company')
        
        if ntn:
            logger.info(f"Verifying NTN: {ntn}")
            ntn_result = self.ntn_engine.verify_ntn(ntn, business_name)
            results['ntn_verification'] = ntn_result
            
            if ntn_result.get('verified'):
                results['confidence'] += 0.3
            else:
                results['recommendations'].append('NTN verification failed. Please verify NTN number.')
        else:
            results['recommendations'].append('NTN not provided. NTN verification recommended.')
        
        # Step 2: Business Verification
        if business_name:
            logger.info(f"Verifying business: {business_name}")
            city = vendor_data.get('city')
            sector = vendor_data.get('sector') or vendor_data.get('category')
            
            business_result = self.business_verifier.verify_business(
                business_name,
                city=city,
                sector=sector
            )
            results['business_verification'] = business_result
            
            if business_result.get('verified'):
                results['confidence'] += 0.3
            else:
                results['recommendations'].append('Business not found in Yellow Pages. Verify business details.')
        else:
            results['recommendations'].append('Business name required for verification.')
        
        # Step 3: Sector Risk Analysis
        sector = vendor_data.get('sector') or vendor_data.get('category')
        employee_count = vendor_data.get('employee_count')
        annual_revenue = vendor_data.get('annual_revenue')
        
        if sector:
            logger.info(f"Analyzing sector risk: {sector}")
            sector_result = self.sector_scorer.get_sector_risk(
                sector,
                employee_count=employee_count,
                annual_revenue=annual_revenue
            )
            results['sector_risk'] = sector_result
            
            # Revenue validation
            if annual_revenue:
                is_valid, message = self.sector_scorer.validate_revenue_range(sector, annual_revenue)
                if not is_valid:
                    results['recommendations'].append(message)
                    sector_result['revenue_warning'] = message
            
            # Add fraud indicators
            if sector_result.get('fraud_indicators'):
                results['recommendations'].extend(sector_result['fraud_indicators'])
        else:
            results['recommendations'].append('Sector information required for risk assessment.')
        
        # Calculate overall risk
        risk_factors = []
        
        # NTN risk
        if results['ntn_verification']:
            if results['ntn_verification'].get('verified'):
                risk_factors.append(0.1)  # Low risk if verified
            else:
                risk_factors.append(0.4)  # High risk if not verified
        
        # Business verification risk
        if results['business_verification']:
            if results['business_verification'].get('verified'):
                confidence = results['business_verification'].get('confidence', 0.5)
                risk_factors.append(0.2 * (1 - confidence))  # Lower confidence = higher risk
            else:
                risk_factors.append(0.3)  # Medium risk if not found
        
        # Sector risk
        if results['sector_risk']:
            sector_risk_score = results['sector_risk'].get('final_risk', 0.5)
            risk_factors.append(sector_risk_score * 0.5)  # Sector contributes 50% to overall risk
        
        # Calculate weighted overall risk
        if risk_factors:
            results['overall_risk'] = sum(risk_factors) / len(risk_factors)
        else:
            results['overall_risk'] = 0.5  # Default medium risk
        
        # Clamp between 0 and 1
        results['overall_risk'] = max(0.0, min(1.0, results['overall_risk']))
        
        # Determine verification status
        if results['confidence'] >= 0.6 and results['overall_risk'] < 0.5:
            results['verification_status'] = 'verified'
        elif results['confidence'] >= 0.4 and results['overall_risk'] < 0.7:
            results['verification_status'] = 'pending_review'
        else:
            results['verification_status'] = 'requires_attention'
        
        # Risk level
        if results['overall_risk'] <= 0.3:
            results['risk_level'] = 'low'
        elif results['overall_risk'] <= 0.6:
            results['risk_level'] = 'medium'
        elif results['overall_risk'] <= 0.8:
            results['risk_level'] = 'high'
        else:
            results['risk_level'] = 'critical'
        
        # Required documents
        if sector:
            results['required_documents'] = self.sector_scorer.get_required_documents(sector)
        else:
            results['required_documents'] = ['NTN', 'Business License', 'SECP Registration', 'Tax Certificate']
        
        logger.info(f"Verification complete. Status: {results['verification_status']}, Risk: {results['risk_level']}")
        
        return results
    
    def get_verification_statistics(self):
        """Get statistics from all verification sources"""
        return {
            'ntn_database': self.ntn_engine.get_statistics(),
            'business_database': self.business_verifier.get_statistics(),
            'sector_data': self.sector_scorer.get_sector_statistics()
        }
    
    def get_pakistani_cities(self):
        """Get list of Pakistani cities with safe fallback"""
        cities = self.business_verifier.get_pakistani_cities()
        if cities:
            return cities
        return [
            "Karachi", "Lahore", "Islamabad", "Rawalpindi", "Faisalabad",
            "Multan", "Peshawar", "Quetta", "Sialkot", "Gujranwala",
            "Hyderabad", "Sukkur", "Bahawalpur", "Mardan", "Sargodha"
        ]
    
    def get_pakistani_sectors(self):
        """Get list of Pakistani sectors with safe fallback"""
        sectors = self.business_verifier.get_pakistani_sectors()
        if sectors:
            return sectors
        return [
            "Textile", "IT & Software", "Pharmaceutical", "Agriculture",
            "Manufacturing", "Construction", "Retail", "Healthcare",
            "Education", "Telecom", "Banking & Finance", "Transport",
            "Food & Beverage", "Energy", "Tourism"
        ]

# Global instance
pakistan_verification = PakistanVerificationSystem()


