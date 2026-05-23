"""
Business Verifier
Verifies businesses against Yellow Pages of Pakistan (67k businesses)
Strict, Deterministic Matching Logic
"""
import pickle
import os
import re
from pathlib import Path
from difflib import SequenceMatcher
import logging

logger = logging.getLogger(__name__)

class BusinessVerifier:
    def __init__(self):
        self.base_dir = Path(__file__).parent.parent.parent
        self.processed_dir = self.base_dir / "data" / "processed"
        self.business_data = None
        self.loaded = False
        
    def load_data(self):
        """Load processed business lookup data"""
        if self.loaded:
            return True
        
        try:
            lookup_file = self.processed_dir / "business_lookup.pkl"
            
            if not lookup_file.exists():
                logger.warning(f"Business lookup file not found at {lookup_file}")
                return False
            
            logger.info("Loading business lookup data...")
            with open(lookup_file, 'rb') as f:
                self.business_data = pickle.load(f)
            
            self.loaded = True
            return True
            
        except Exception as e:
            logger.error(f"Error loading business data: {e}")
            return False
    
    def _normalize_name(self, name):
        """
        Normalize input: lowercase, remove punctuation, expand abbreviations
        "IT Solutions (Pvt.) Ltd" -> "it solutions private limited"
        """
        if not name:
            return ""
        
        # Lowercase
        name = name.lower()
        
        # Remove punctuation (keep alphanumeric and spaces)
        name = re.sub(r'[^\w\s]', ' ', name)
        
        # Remove extra spaces
        name = ' '.join(name.split())
        
        # Expand abbreviations
        replacements = {
            'pvt': 'private',
            'ltd': 'limited',
            'co': 'company',
            'inc': 'incorporated',
            'corp': 'corporation',
            'pk': 'pakistan',
            'm/s': 'ms',
            'govt': 'government'
        }
        
        tokens = name.split()
        normalized_tokens = [replacements.get(t, t) for t in tokens]
        
        return ' '.join(normalized_tokens)

    def _calculate_similarity(self, name1, name2):
        """Calculate string similarity using SequenceMatcher"""
        return SequenceMatcher(None, name1, name2).ratio()

    def verify_business(self, business_name, city=None, sector=None):
        """
        Verify business against Yellow Pages with STRICT deterministic matching.
        """
        if not self.load_data():
            return {'verified': False, 'error': 'Database not loaded', 'confidence': 0.0}
        
        if not business_name or len(business_name) < 2:
            return {'verified': False, 'error': 'Input too short', 'confidence': 0.0}
        
        # 1. Normalization
        input_norm = self._normalize_name(business_name)
        input_tokens = set(input_norm.split())
        
        all_businesses = self.business_data.get('all_businesses', [])
        candidates = []
        
        # 2. Strict Filtering
        for biz in all_businesses:
            biz_name = biz.get('name', '')
            biz_norm = self._normalize_name(biz_name)
            
            # --- Prefix-Based Filter ---
            # Strict: Must start with input OR (if input > 3 chars) a token must start with input
            prefix_match = biz_norm.startswith(input_norm)
            
            token_match = False
            if not prefix_match and len(input_norm) >= 3:
                # Check if any token starts with input (e.g. input "tele" matches "pakistan telecom")
                for token in biz_norm.split():
                    if token.startswith(input_norm):
                        token_match = True
                        break
            
            if not (prefix_match or token_match):
                continue # Reject immediately
            
            # --- City & Sector Filter (Hard Constraint) ---
            if city:
                biz_city = (biz.get('city') or '').lower()
                if city.lower() not in biz_city:
                    continue
            
            if sector:
                biz_sector = (biz.get('sector') or '').lower()
                if sector.lower() not in biz_sector:
                    continue
            
            # --- Token Similarity Filter ---
            biz_tokens = set(biz_norm.split())
            intersection = input_tokens.intersection(biz_tokens)
            union = input_tokens.union(biz_tokens)
            jaccard = len(intersection) / len(union) if union else 0.0
            
            # Reject low token overlap unless it's a very strong prefix match
            if jaccard < 0.3 and not prefix_match:
                continue
                
            candidates.append({
                'biz': biz,
                'norm': biz_norm,
                'prefix_match': prefix_match,
                'jaccard': jaccard
            })
            
        # 3. Scoring
        scored_results = []
        for cand in candidates:
            # Name Similarity (Fuzz)
            similarity = self._calculate_similarity(input_norm, cand['norm'])
            
            # Weighted Score
            # Prefix: 50%
            # Token: 30%
            # Fuzz: 20%
            
            prefix_score = 1.0 if cand['prefix_match'] else 0.8
            final_score = (0.5 * prefix_score) + (0.3 * cand['jaccard']) + (0.2 * similarity)
            
            # Normalize to 0-100 confidence
            confidence = round(final_score * 100, 1)
            
            # --- Threshold Cutoff ---
            if confidence >= 60.0:
                scored_results.append({
                    **cand['biz'],
                    'confidence': confidence,
                    'similarity': round(similarity * 100, 1),
                    'match_details': {
                        'prefix_match': 'Yes' if cand['prefix_match'] else 'No',
                        'token_overlap': f"{int(cand['jaccard']*100)}%",
                        'name_similarity': f"{int(similarity*100)}%"
                    }
                })
        
        # 4. Ranking
        scored_results.sort(key=lambda x: x['confidence'], reverse=True)
        
        if not scored_results:
            return {
                'verified': False,
                'error': 'Business Not Found',
                'confidence': 0.0,
                'business_name': business_name
            }
        
        best_match = scored_results[0]
        
        return {
            'verified': True,
            'business_name': best_match.get('name'),
            'city': best_match.get('city'),
            'sector': best_match.get('sector'),
            'address': best_match.get('address'),
            'phone': best_match.get('phone'),
            'confidence': best_match['confidence'],
            'match_details': best_match['match_details'],
            'source': 'Yellow Pages of Pakistan',
            'all_matches': scored_results[:3] # Top 3 matches
        }

    def get_pakistani_cities(self):
        """Get list of Pakistani cities from database"""
        if not self.load_data(): return []
        cities = set()
        for city in self.business_data.get('by_city', {}).keys():
            clean_city = city.replace(',', '').replace('.', '').strip().title()
            if len(clean_city) >= 3:
                cities.add(clean_city)
        return sorted(list(cities))
    
    def get_pakistani_sectors(self):
        """Get list of Pakistani sectors from database"""
        if not self.load_data(): return []
        by_sector = self.business_data.get('by_sector', {})
        valid_sectors = []
        for sector, businesses in by_sector.items():
            clean_sector = sector.replace('"', '').replace("'", "").strip()
            if len(clean_sector) >= 3 and len(businesses) > 2:
                valid_sectors.append(clean_sector.title())
        if len(valid_sectors) < 10:
            return sorted(list(set(s.replace('"', '').strip() for s in by_sector.keys())))
        return sorted(list(set(valid_sectors)))
        
    def get_statistics(self):
        if not self.load_data(): return None
        return {
            'total_businesses': len(self.business_data.get('all_businesses', [])),
            'cities': len(self.business_data.get('by_city', {})),
            'sectors': len(self.business_data.get('by_sector', {})),
            'source': 'Yellow Pages of Pakistan',
            'loaded': True
        }

business_verifier = BusinessVerifier()

