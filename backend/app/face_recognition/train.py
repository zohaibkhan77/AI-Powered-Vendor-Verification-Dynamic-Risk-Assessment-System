import os
import torch
import torch.nn as nn
import torch.optim as optim
from torch.utils.data import DataLoader
from torchvision import transforms
from app.face_recognition.dataset import FaceDataset
from app.face_recognition.model import FaceRecognitionModel, ArcFaceHead
import tqdm

def train_arcface():
    # Config
    BATCH_SIZE = 32
    LR = 0.001
    EPOCHS = 20
    DEVICE = 'cuda' if torch.cuda.is_available() else 'cpu'
    
    # Use the mounted path inside Docker
    DATASET_PATH = '/app/id_dataset' 
    MODEL_SAVE_PATH = '/app/app/face_recognition/model_artifacts'
    os.makedirs(MODEL_SAVE_PATH, exist_ok=True)

    print(f"Using device: {DEVICE}")

    # Transforms
    transform = transforms.Compose([
        transforms.Resize((112, 112)),
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.5, 0.5, 0.5], std=[0.5, 0.5, 0.5])
    ])

    # Datasets
    print("Loading dataset...")
    try:
        train_dataset = FaceDataset(DATASET_PATH, transform=transform)
        num_classes = len(train_dataset.class_to_idx)
        print(f"Found {num_classes} identities in dataset.")
        
        if num_classes < 2:
            print("Not enough classes to train. Need at least 2.")
            return
            
        train_loader = DataLoader(train_dataset, batch_size=BATCH_SIZE, shuffle=True, num_workers=0)
    except Exception as e:
        print(f"Failed to load dataset: {e}")
        return

    # Model
    model = FaceRecognitionModel(embedding_size=512).to(DEVICE)
    metric_fc = ArcFaceHead(512, num_classes).to(DEVICE)

    # Optimizer
    optimizer = optim.Adam([
        {'params': model.parameters()},
        {'params': metric_fc.parameters()}
    ], lr=LR)

    criterion = nn.CrossEntropyLoss()
    scheduler = optim.lr_scheduler.StepLR(optimizer, step_size=5, gamma=0.1)

    # Training Loop
    print("Starting training...")
    for epoch in range(EPOCHS):
        model.train()
        metric_fc.train()
        total_loss = 0
        
        pbar = tqdm.tqdm(train_loader, desc=f"Epoch {epoch+1}/{EPOCHS}")
        for imgs, labels in pbar:
            imgs, labels = imgs.to(DEVICE), labels.to(DEVICE).long()
            
            optimizer.zero_grad()
            embeddings = model(imgs)
            logits = metric_fc(embeddings, labels)
            loss = criterion(logits, labels)
            loss.backward()
            optimizer.step()
            
            total_loss += loss.item()
            pbar.set_postfix({'loss': total_loss / (pbar.n + 1)})
        
        scheduler.step()

        # Save Checkpoint
        save_path = os.path.join(MODEL_SAVE_PATH, 'arcface_model.pth')
        torch.save(model.state_dict(), save_path)
        print(f"Epoch {epoch+1} done. Model saved to {save_path}")

if __name__ == "__main__":
    train_arcface()
