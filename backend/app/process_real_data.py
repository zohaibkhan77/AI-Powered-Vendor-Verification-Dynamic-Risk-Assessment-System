"""
Data Processing Pipeline for Pakistan Business Datasets
Processes Tax Directory, Yellow Pages, and Startup Census data
"""
import os
import zipfile
import pandas as pd
import pickle
import json
from pathlib import Path
# from tqdm import tqdm
import logging
from openpyxl import load_workbook
import shutil

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Base directory - adjust if needed
BASE_DIR = Path(__file__).parent.parent.parent
DATA_DIR = BASE_DIR / "data"
PROCESSED_DIR = DATA_DIR / "processed"

# Create directories
DATA_DIR.mkdir(exist_ok=True)
PROCESSED_DIR.mkdir(exist_ok=True)

class PakistanDataProcessor:
    def __init__(self):
        self.tax_directory_path = BASE_DIR / "TAX DIRECTORY OF PAKISTAN 2018 (Excel Data).zip"
        # Fallback: some setups provide the Excel extracted in a folder
        self.tax_directory_excel_folder = BASE_DIR / "TAX DIRECTORY OF PAKISTAN 2018 (Excel Data)"
        self.yellow_pages_path = BASE_DIR / "yellow-pages-of-pakistan-mukarram-pasha.zip"
        # Folder fallback for Yellow Pages
        self.yellow_pages_dir = BASE_DIR / "yellow-pages-of-pakistan-mukarram-pasha"
        self.startup_census_path = BASE_DIR / "pakistan-startup-census.csv"
        
    def process_tax_directory(self):
        """Process Tax Directory data (ZIP preferred, Excel folder fallback)"""
        logger.info("Processing Tax Directory...")
        
        if not self.tax_directory_path.exists():
            # Try Excel folder fallback
            if self.tax_directory_excel_folder.exists():
                logger.info(f"Using Excel folder fallback: {self.tax_directory_excel_folder}")
                return self._process_tax_directory_excel_folder(self.tax_directory_excel_folder)
            else:
                logger.error("Tax Directory source not found (ZIP or Excel folder)")
                return False
        
        try:
            # Extract ZIP
            extract_dir = DATA_DIR / "tax_directory"
            extract_dir.mkdir(exist_ok=True)
            
            logger.info("Extracting Tax Directory ZIP...")
            with zipfile.ZipFile(self.tax_directory_path, 'r') as zip_ref:
                zip_ref.extractall(extract_dir)
            
            return self._process_tax_directory_excel_folder(extract_dir)
            
        except Exception as e:
            logger.error(f"Error processing Tax Directory ZIP: {e}")
            return False

    def _process_tax_directory_excel_folder(self, folder_path: Path):
        """Process Excel files directly from a provided folder path."""
        try:
            excel_files = list(Path(folder_path).rglob("*.xlsx")) + list(Path(folder_path).rglob("*.xls"))
            if not excel_files:
                logger.error(f"No Excel files found in {folder_path}")
                return False
            
            ntn_lookup = {}
            total_records = 0
            
            # for excel_file in tqdm(excel_files, desc="Processing Excel files"):
            for excel_file in excel_files:
                logger.info(f"Processing file: {excel_file}")
                try:
                    wb = load_workbook(filename=str(excel_file), read_only=True, data_only=True)
                    for sheet_name in wb.sheetnames:
                        ws = wb[sheet_name]
                        ntn_idx = None
                        name_idx = None
                        header_set = False
                        
                        logger.info(f"Processing sheet: {sheet_name} in {excel_file.name}")
                        
                        processed_count_debug = 0
                        
                        for i, row in enumerate(ws.iter_rows(values_only=True)):
                            # Header detection
                            if not header_set:
                                # Hard fallback for known file structure (Row 0 is header)
                                if i == 0:
                                    # Based on inspection: Row 0: ('Sr', 'TaxpayerName', 'RegistrationNo', ...)
                                    # TaxpayerName -> idx 1
                                    # RegistrationNo -> idx 2
                                    logger.info("Using hardcoded indices for Tax Directory")
                                    ntn_idx = 2
                                    name_idx = 1
                                    header_set = True
                                    continue
                                continue

                            # Process Data
                            try:
                                if ntn_idx >= len(row) or name_idx >= len(row):
                                    continue
                                    
                                ntn = row[ntn_idx]
                                name = row[name_idx]
                                
                                if ntn is None or name is None:
                                    continue
                                
                                ntn = str(ntn).strip()
                                name = str(name).strip()
                                
                                # Debug first few rows
                                if processed_count_debug < 5:
                                    logger.info(f"Row {i}: NTN='{ntn}', Name='{name}'")
                                    processed_count_debug += 1
                                
                                # Skip headers if repeated
                                if ntn.lower() == 'registrationno' or name.lower() == 'taxpayername':
                                    continue
                                
                                # Basic validation
                                if len(ntn) < 4: 
                                    continue
                                    
                                ntn_clean = ntn.replace('-', '').replace(' ', '').replace('_', '')
                                
                                if ntn_clean.isdigit():
                                    ntn_lookup[ntn_clean] = {
                                        'ntn': ntn,
                                        'name': name,
                                        'original_name': name
                                    }
                                    total_records += 1
                                    if total_records % 10000 == 0:
                                        logger.info(f"Processed {total_records} NTN records...")
                                    
                                    # LIMIT FOR DEBUGGING/SPEED - Uncomment to limit
                                    # if total_records >= 50000:
                                    #     logger.info("Reached 50,000 records limit for quick setup.")
                                    #     break
                                        
                            except Exception as inner_e:
                                continue
                        
                        # if total_records >= 50000:
                        #     break
                                
                except Exception as e:
                    logger.error(f"Error processing {excel_file}: {e}")
                
                # if total_records >= 50000:
                #     break
        
            logger.info(f"Total NTN records processed: {total_records}")
            
            if total_records > 0:
                logger.info("Saving NTN lookup to pickle...")
                with open(PROCESSED_DIR / "ntn_lookup.pkl", 'wb') as f:
                    pickle.dump(ntn_lookup, f)
                
                # Save metadata
                metadata = {
                    'total_records': total_records,
                    'source': 'Tax Directory 2018',
                    'processed_date': str(pd.Timestamp.now())
                }
                with open(PROCESSED_DIR / "ntn_metadata.json", 'w') as f:
                    json.dump(metadata, f)
                return True
            else:
                logger.error("No NTN records found!")
                return False
                
        except Exception as e:
            logger.error(f"Error processing Tax Directory: {e}")
            return False

    def process_yellow_pages(self):
        """Process Yellow Pages data"""
        logger.info("Processing Yellow Pages...")
        
        csv_files = []
        if self.yellow_pages_dir.exists():
            csv_files = list(self.yellow_pages_dir.glob("*.csv"))
        elif self.yellow_pages_path.exists():
            # Extract logic...
            pass
            
        if not csv_files:
            logger.error("No CSV files found for Yellow Pages")
            return False
            
        business_lookup = {
            'by_name': {},
            'by_city': {},
            'by_sector': {},
            'all_businesses': []
        }
        
        total_records = 0
        
        # for csv_file in tqdm(csv_files, desc="Processing Yellow Pages"):
        for csv_file in csv_files:
            try:
                logger.info(f"Processing CSV: {csv_file.name}")
                # Use on_bad_lines='skip'
                df = pd.read_csv(csv_file, on_bad_lines='skip', encoding='utf-8')
                df.columns = [str(c).strip().lower() for c in df.columns]
                
                name_col = next((c for c in df.columns if 'business' in c and 'name' in c), None)
                if not name_col:
                     name_col = next((c for c in df.columns if 'name' in c and 'contact' not in c), None)
                
                city_col = next((c for c in df.columns if 'city' in c), None)
                sector_col = next((c for c in df.columns if 'service' in c or 'category' in c or 'sector' in c), None)
                
                if not name_col:
                    logger.warning(f"Skipping {csv_file.name}: No name column found")
                    continue
                
                rows_added = 0
                for _, row in df.iterrows():
                    name = str(row[name_col]).strip() if pd.notna(row[name_col]) else None
                    if not name or name.lower() == 'nan':
                        continue
                        
                    city = str(row[city_col]).strip() if city_col and pd.notna(row[city_col]) else 'Unknown'
                    raw_sector = str(row[sector_col]).strip() if sector_col and pd.notna(row[sector_col]) else 'Unknown'
                    
                    # Clean sector: take first item before comma, truncate if needed
                    sector = raw_sector.split(',')[0].strip()
                    if len(sector) > 40:
                        sector = sector[:40] + "..."
                    
                    record = {
                        'name': name,
                        'city': city,
                        'sector': sector,
                        'full_services': raw_sector,
                        'source': csv_file.name
                    }
                    
                    name_lower = name.lower()
                    if name_lower not in business_lookup['by_name']:
                        business_lookup['by_name'][name_lower] = []
                    business_lookup['by_name'][name_lower].append(record)
                    
                    # Populate by_city
                    city_lower = city.lower()
                    if city_lower not in business_lookup['by_city']:
                        business_lookup['by_city'][city_lower] = []
                    business_lookup['by_city'][city_lower].append(record)
                    
                    # Populate by_sector
                    sector_lower = sector.lower()
                    if sector_lower not in business_lookup['by_sector']:
                        business_lookup['by_sector'][sector_lower] = []
                    business_lookup['by_sector'][sector_lower].append(record)
                    
                    business_lookup['all_businesses'].append(record)
                    total_records += 1
                    rows_added += 1
                
                logger.info(f"Added {rows_added} records from {csv_file.name}")
                    
            except Exception as e:
                logger.error(f"Error processing {csv_file.name}: {e}")
                
        logger.info(f"Total business records processed: {total_records}")
        
        if total_records > 0:
            with open(PROCESSED_DIR / "business_lookup.pkl", 'wb') as f:
                pickle.dump(business_lookup, f)
            return True
        else:
            return False

    def process_all(self):
        """Run all processing tasks"""
        logger.info("Starting data processing...")
        # self.process_tax_directory()
        self.process_yellow_pages()
        logger.info("Data processing complete!")

if __name__ == "__main__":
    processor = PakistanDataProcessor()
    processor.process_all()

