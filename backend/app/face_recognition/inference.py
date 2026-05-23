import torch
import torch.nn.functional as F
from torchvision import transforms
from PIL import Image
from app.face_recognition.model import FaceRecognitionModel
import os
import io
import cv2
import numpy as np
from facenet_pytorch.models.mtcnn import MTCNN

def enhance_id_face(img_pil):
    """
    Apply enhancement ONLY on the CNIC face image.
    Input: PIL Image
    Output: PIL Image
    """
    try:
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
    except Exception as e:
        print(f"Enhancement error: {e}")
        return img_pil

class FaceVerifier:
    def __init__(self, model_path='/app/app/face_recognition/model_artifacts/arcface_model.pth'):
        self.device = 'cuda' if torch.cuda.is_available() else 'cpu'
        
        # Initialize MTCNN
        # keep_all=False: return only the largest face
        self.mtcnn = MTCNN(image_size=112, margin=20, keep_all=False, select_largest=True, post_process=False, device=self.device)
        
        self.model = FaceRecognitionModel(embedding_size=512, pretrained=False).to(self.device)
        
        if os.path.exists(model_path):
            print(f"Loading face model from {model_path}")
            try:
                self.model.load_state_dict(torch.load(model_path, map_location=self.device))
            except Exception as e:
                print(f"Error loading model weights: {e}")
        else:
            print(f"Warning: Model weights not found at {model_path}. Using initialized weights (untrained).")
            
        self.model.eval()
            
        self.transform = transforms.Compose([
            transforms.Resize((112, 112)),
            transforms.ToTensor(),
            transforms.Normalize(mean=[0.5, 0.5, 0.5], std=[0.5, 0.5, 0.5])
        ])

    def estimate_head_turn(self, image_file):
        try:
            if hasattr(image_file, 'read'):
                image_file.seek(0)
                img = Image.open(image_file).convert('RGB')
            elif isinstance(image_file, (str, bytes, io.BytesIO)):
                img = Image.open(image_file).convert('RGB')
            elif isinstance(image_file, Image.Image):
                img = image_file.convert('RGB')
            else:
                img = Image.open(image_file).convert('RGB')

            try:
                boxes, _, landmarks = self.mtcnn.detect(img, landmarks=True)
            except TypeError:
                boxes, _ = self.mtcnn.detect(img)
                landmarks = None

            if boxes is None or landmarks is None or len(landmarks) == 0:
                return None

            lm = landmarks[0]
            left_eye = lm[0]
            right_eye = lm[1]
            nose = lm[2]

            eye_dx = float(right_eye[0] - left_eye[0])
            if abs(eye_dx) < 1e-6:
                return None

            mid_eye_x = float(left_eye[0] + right_eye[0]) / 2.0
            yaw_ratio = float(nose[0] - mid_eye_x) / abs(eye_dx)

            label = "center"
            if yaw_ratio > 0.08:
                label = "right"
            elif yaw_ratio < -0.08:
                label = "left"

            return {
                "yaw_ratio": round(yaw_ratio, 4),
                "yaw_label": label
            }
        except Exception:
            return None

    def get_embedding(self, image_file, is_cnic=False):
        """
        Generate embedding for a single image.
        Returns: (embedding_tensor, face_crop_pil)
        """
        try:
            # 1. Load
            if hasattr(image_file, 'read'):
                image_file.seek(0)
                img = Image.open(image_file).convert('RGB')
            elif isinstance(image_file, (str, bytes, io.BytesIO)):
                img = Image.open(image_file).convert('RGB')
            elif isinstance(image_file, Image.Image):
                img = image_file.convert('RGB')
            else:
                img = Image.open(image_file).convert('RGB')

            # 2. Face Detection & Cropping (MTCNN)
            margin = 30 if is_cnic else 20
            face_crop = img
            
            try:
                boxes, _ = self.mtcnn.detect(img)
                if boxes is not None:
                    # Liveness Check 1: Ensure only one face (handled by select_largest=True in init, but good to know)
                    if len(boxes) > 1:
                        print("Warning: Multiple faces detected, using largest.")
                    
                    box = boxes[0]
                    x1, y1, x2, y2 = box
                    x1 = max(0, x1 - margin)
                    y1 = max(0, y1 - margin)
                    x2 = min(img.width, x2 + margin)
                    y2 = min(img.height, y2 + margin)
                    face_crop = img.crop((x1, y1, x2, y2))
                else:
                    print("No face detected by MTCNN, using full image.")
            except Exception as e:
                print(f"MTCNN detection failed: {e}")

            # 3. Enhancement (Only for ID)
            if is_cnic:
                face_crop = enhance_id_face(face_crop)

            # 4. Transform & Inference
            img_tensor = self.transform(face_crop).unsqueeze(0).to(self.device)
            
            with torch.no_grad():
                embedding = self.model(img_tensor)
                embedding = F.normalize(embedding, p=2, dim=1)
                
            return embedding, face_crop
            
        except Exception as e:
            print(f"Embedding generation error: {e}")
            return None, None

    def verify_face(self, selfie_file, id_file):
        """
        Verify if selfie matches ID card photo.
        """
        try:
            feat1, _ = self.get_embedding(selfie_file, is_cnic=False)
            feat2, _ = self.get_embedding(id_file, is_cnic=True)
            
            if feat1 is None or feat2 is None:
                raise Exception("Failed to generate embeddings")

            similarity = torch.cosine_similarity(feat1, feat2).item()
                
            # 4. Threshold Logic (Balanced for Real-World Data)
            # ≥ 0.40 Match (adjusted for webcam/cross-domain)
            # 0.30 – 0.39 Medium Risk (Manual Review)
            # < 0.30 High Risk (Mismatch)
            
            if similarity >= 0.40:
                match = True
                risk_level = "LOW"
                remarks = "Face similarity is acceptable. Verified."
            elif similarity >= 0.30:
                match = True 
                risk_level = "MEDIUM"
                remarks = "Face similarity is moderate. Manual review recommended."
            else:
                match = False
                risk_level = "HIGH"
                remarks = "Face mismatch detected. Verification failed."
                
            return {
                "similarity": round(similarity, 4),
                "match": match,
                "risk_level": risk_level,
                "remarks": remarks
            }
            
        except Exception as e:
            print(f"Verification error: {e}")
            return {
                "similarity": 0.0,
                "match": False,
                "risk_level": "HIGH",
                "remarks": f"Error during verification: {str(e)}"
            }
