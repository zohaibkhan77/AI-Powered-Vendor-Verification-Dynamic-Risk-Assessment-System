"""
NTN Verification Engine
Validates NTN against Tax Directory of Pakistan (2.74M records)
"""
import pickle
import os
import re
from pathlib import Path
from difflib import SequenceMatcher
import logging

logger = logging.getLogger(__name__)

class NTNVerificationEngine:
    def __init__(self):
        self.base_dir = Path(__file__).parent.parent.parent
        self.processed_dir = self.base_dir / "data" / "processed"
        self.ntn_lookup = None
        self.loaded = False
        
    def load_data(self):
        """Load processed NTN lookup data"""
        if self.loaded:
            return True
        
        try:
            lookup_file = self.processed_dir / "ntn_lookup.pkl"
            
            if not lookup_file.exists():
                logger.warning(f"NTN lookup file not found at {lookup_file}")
                logger.warning("Please run process_real_data.py first")
                return False
            
            logger.info("Loading NTN lookup data...")
            with open(lookup_file, 'rb') as f:
                self.ntn_lookup = pickle.load(f)
            
            self.loaded = True
            logger.info(f"✅ Loaded {len(self.ntn_lookup):,} NTN records")
            return True
            
        except Exception as e:
            logger.error(f"Error loading NTN data: {e}")
            return False
    
    def validate_ntn_format(self, ntn):
        """Validate NTN format (Pakistani NTN format)"""
        if not ntn:
            return False, "NTN is required"
        
        # Clean NTN
        ntn_clean = str(ntn).strip().replace('-', '').replace(' ', '').replace('_', '')
        
        # Pakistani NTN format: Usually 7-8 digits, sometimes with dash (e.g., 1234567-1)
        if not ntn_clean.isdigit():
            return False, "NTN must contain only digits"
        
        if len(ntn_clean) < 7 or len(ntn_clean) > 13:
            return False, f"NTN must be 7-13 digits (got {len(ntn_clean)})"
        
        return True, ntn_clean
    
    def verify_ntn(self, ntn, business_name=None):
        """
        Verify NTN against Tax Directory
        
        Args:
            ntn: NTN number to verify
            business_name: Optional business name for cross-checking
        
        Returns:
            dict with verification results
        """
        if not self.load_data():
            return {
                'verified': False,
                'error': 'NTN database not loaded. Please process data first.',
                'confidence': 0.0
            }
        
        # Validate format
        is_valid, ntn_clean = self.validate_ntn_format(ntn)
        if not is_valid:
            return {
                'verified': False,
                'error': ntn_clean,  # Error message
                'confidence': 0.0,
                'ntn': ntn
            }
        
        # Check if NTN exists
        ntn_data = self.ntn_lookup.get(ntn_clean)
        
        if not ntn_data:
            return {
                'verified': False,
                'error': 'NTN not found in Tax Directory',
                'confidence': 0.0,
                'ntn': ntn,
                'ntn_clean': ntn_clean
            }
        
        # NTN found
        result = {
            'verified': True,
            'ntn': ntn_data.get('ntn'),
            'ntn_clean': ntn_clean,
            'registered_name': ntn_data.get('name'),
            'confidence': 0.8,  # Base confidence for NTN match
            'source': 'Tax Directory of Pakistan 2018',
            'total_records': len(self.ntn_lookup)
        }
        
        # Cross-check with business name if provided
        if business_name:
            name_similarity = self._calculate_name_similarity(
                business_name.lower(),
                ntn_data.get('name', '').lower()
            )
            
            result['name_match'] = name_similarity > 0.7
            result['name_similarity'] = name_similarity
            result['provided_name'] = business_name
            
            # Adjust confidence based on name match
            if name_similarity > 0.9:
                result['confidence'] = 0.95
            elif name_similarity > 0.7:
                result['confidence'] = 0.85
            else:
                result['confidence'] = 0.7
                result['warning'] = 'Business name does not match registered name'
        
        return result
    
    def _calculate_name_similarity(self, name1, name2):
        """Calculate similarity between two business names"""
        if not name1 or not name2:
            return 0.0
        
        # Remove common words
        common_words = ['pvt', 'ltd', 'limited', 'private', 'company', 'co', 'inc', 'incorporated']
        words1 = [w for w in name1.split() if w not in common_words]
        words2 = [w for w in name2.split() if w not in common_words]
        
        name1_clean = ' '.join(words1)
        name2_clean = ' '.join(words2)
        
        # Use SequenceMatcher for similarity
        similarity = SequenceMatcher(None, name1_clean, name2_clean).ratio()
        
        return similarity
    
    def search_by_name(self, business_name, limit=10):
        """Search NTN records by business name"""
        if not self.load_data():
            return []
        
        if not business_name:
            return []
        
        results = []
        business_name_lower = business_name.lower()
        
        # Search through all records
        for ntn_clean, ntn_data in self.ntn_lookup.items():
            registered_name = ntn_data.get('name', '').lower()
            
            if business_name_lower in registered_name or registered_name in business_name_lower:
                similarity = self._calculate_name_similarity(business_name, registered_name)
                
                if similarity > 0.5:  # Minimum similarity threshold
                    results.append({
                        'ntn': ntn_data.get('ntn'),
                        'registered_name': ntn_data.get('name'),
                        'similarity': similarity
                    })
        
        # Sort by similarity
        results.sort(key=lambda x: x['similarity'], reverse=True)
        
        return results[:limit]
    
    def get_statistics(self):
        """Get NTN database statistics"""
        if not self.load_data():
            return None
        
        return {
            'total_records': len(self.ntn_lookup),
            'source': 'Tax Directory of Pakistan 2018',
            'loaded': True
        }

# Global instance
ntn_engine = NTNVerificationEngine()


