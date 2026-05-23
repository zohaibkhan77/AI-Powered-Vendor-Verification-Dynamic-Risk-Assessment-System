import os
import cv2
import torch
import pandas as pd
from torch.utils.data import Dataset
from PIL import Image
import numpy as np
# from facenet_pytorch.models.mtcnn import MTCNN # Disabled due to instability in training

try:
    from pillow_heif import register_heif_opener
    register_heif_opener()
except ImportError:
    pass

def enhance_id_face(img_pil):
    """
    Apply enhancement ONLY on the CNIC face image.
    Input: PIL Image
    Output: PIL Image
    """
    # Convert PIL to cv2 (RGB -> BGR)
    img = cv2.cvtColor(np.array(img_pil), cv2.COLOR_RGB2BGR)
    
    # Grayscale
    img_gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    # Histogram Equalization
    img_eq = cv2.equalizeHist(img_gray)
    # Gaussian Blur
    img_blur = cv2.GaussianBlur(img_eq, (3, 3), 0)
    # Back to RGB
    img_out = cv2.cvtColor(img_blur, cv2.COLOR_GRAY2RGB)
    
    return Image.fromarray(img_out)

class FaceDataset(Dataset):
    def __init__(self, dataset_path, transform=None):
        self.dataset_path = dataset_path
        self.files_path = os.path.join(dataset_path, 'files')
        self.csv_path = os.path.join(dataset_path, 'Selie_ID.csv')
        self.transform = transform
        self.samples = []
        self.class_to_idx = {}
        
        # Initialize MTCNN for face detection during training
        # Disabled due to container instability/crashes during training loop
        # self.mtcnn = MTCNN(image_size=112, margin=20, keep_all=False, select_largest=True, post_process=False, device='cpu')

        # Read CSV
        try:
            df = pd.read_csv(self.csv_path, sep=';')
            self.set_ids = df['set_id'].tolist()
        except Exception as e:
            print(f"Error reading CSV: {e}")
            self.set_ids = []

        self._prepare_data()

    def _prepare_data(self):
        # Map set_id to class index (0 to N-1)
        valid_ids = sorted([int(x) for x in self.set_ids])
        self.class_to_idx = {sid: i for i, sid in enumerate(valid_ids)}
        
        for set_id in valid_ids:
            folder_path = os.path.join(self.files_path, str(set_id))
            if not os.path.exists(folder_path):
                continue
            
            images = os.listdir(folder_path)
            # Use both Selfies and IDs for training
            for img_name in images:
                if img_name.lower().endswith(('.jpg', '.jpeg', '.png', '.heic')):
                    img_path = os.path.join(folder_path, img_name)
                    self.samples.append((img_path, self.class_to_idx[set_id]))

    def __len__(self):
        return len(self.samples)

    def __getitem__(self, idx):
        img_path, label = self.samples[idx]
        
        try:
            # Open image
            img = Image.open(img_path).convert('RGB')
            
            # Skip MTCNN for training stability, rely on Resize
            # In a real scenario, we would pre-process the dataset offline.
            img_cropped = img.resize((112, 112))

            # 2. Enhancement (Only for IDs)
            if "id" in os.path.basename(img_path).lower() or "cnic" in os.path.basename(img_path).lower():
                img_final = enhance_id_face(img_cropped)
            else:
                img_final = img_cropped

            # 3. Transform (Resize to 112x112 if not already, ToTensor, Normalize)
            if self.transform:
                img_tensor = self.transform(img_final)
                return img_tensor, label
            
            return img_final, label

        except Exception as e:
            # Fallback for corrupt images
            print(f"Error loading {img_path}: {e}")
            img = Image.new('RGB', (112, 112))
            if self.transform:
                return self.transform(img), label
            return img, label
