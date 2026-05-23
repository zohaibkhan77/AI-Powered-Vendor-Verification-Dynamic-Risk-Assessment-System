FROM python:3.9-slim

WORKDIR /app

RUN apt-get update && apt-get install -y \
    libgl1 \
    libglib2.0-0 \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .

# 1. Install heavy AI libs (Torch CPU) first to leverage Docker cache
RUN pip install --default-timeout=10000 --no-cache-dir \
    torch torchvision --index-url https://download.pytorch.org/whl/cpu

# 2. Install the rest
RUN pip install --default-timeout=10000 --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 5000

CMD ["gunicorn", "--bind", "0.0.0.0:5000", "run:app"]


