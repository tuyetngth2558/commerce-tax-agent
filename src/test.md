# Hướng Dẫn Deploy Ứng Dụng Lên Google Cloud bằng Docker và CI/CD

## Kiến trúc tổng quát

```text
Local Code -> GitHub -> GitHub Actions -> Docker Build -> Push lên Artifact Registry
                                                |
                                                v
                                         SSH vào Google Cloud VM
                                                |
                                                v
                                           docker pull
                                           docker compose up -d
```

---

## Bước 1: Chuẩn bị ứng dụng

### Dockerfile (ví dụ FastAPI)

```dockerfile
FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 8000

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
```

### .dockerignore

```text
.git
venv
__pycache__
.env
```

### requirements.txt

```text
fastapi
uvicorn
```

---

## Bước 2: Tạo tài khoản và project Google Cloud

1. Truy cập https://console.cloud.google.com
2. Tạo Project mới.
3. Bật Billing.
4. Bật Compute Engine API.

---

## Bước 3: Tạo VM Server

1. Compute Engine -> VM instances -> Create Instance
2. Cấu hình:
   - Name: ai-server
   - Region: asia-southeast1
   - Machine type: e2-medium
   - OS: Ubuntu 22.04
3. Tick:
   - Allow HTTP traffic
   - Allow HTTPS traffic
4. Create

---

## Bước 4: SSH vào server

```bash
gcloud compute ssh ai-server --zone=asia-southeast1-b
```

Hoặc dùng nút SSH trên giao diện web.

---

## Bước 5: Cài Docker trên VM

```bash
sudo apt update
sudo apt install -y docker.io docker-compose-plugin
sudo systemctl enable docker
sudo systemctl start docker
sudo usermod -aG docker $USER
exit
```

Đăng nhập lại rồi kiểm tra:

```bash
docker --version
docker compose version
```

---

## Bước 6: Tạo thư mục deploy

```bash
mkdir -p ~/app
cd ~/app
```

---

## Bước 7: Tạo docker-compose.yml

```yaml
services:
  app:
    image: REGION-docker.pkg.dev/PROJECT_ID/ai-repo/myapp:latest
    container_name: myapp
    ports:
      - "8000:8000"
    restart: always
```

---

## Bước 8: Tạo Artifact Registry

1. Google Cloud -> Artifact Registry
2. Create Repository
3. Format: Docker
4. Name: ai-repo
5. Region: asia-southeast1

---

## Bước 9: Cấu hình local

Cài Google Cloud CLI:
https://cloud.google.com/sdk/docs/install

Đăng nhập:

```bash
gcloud auth login
gcloud config set project PROJECT_ID
gcloud auth configure-docker asia-southeast1-docker.pkg.dev
```

---

## Bước 10: Build và Push Docker Image

```bash
docker build -t asia-southeast1-docker.pkg.dev/PROJECT_ID/ai-repo/myapp:latest .
docker push asia-southeast1-docker.pkg.dev/PROJECT_ID/ai-repo/myapp:latest
```

---

## Bước 11: Deploy thủ công lần đầu

SSH vào VM:

```bash
gcloud compute ssh ai-server --zone=asia-southeast1-b
```

Trên VM:

```bash
gcloud auth configure-docker asia-southeast1-docker.pkg.dev
cd ~/app
docker compose pull
docker compose up -d
docker ps
```

---

## Bước 12: Mở firewall nếu cần

```bash
gcloud compute firewall-rules create allow-8000   --allow tcp:8000   --target-tags=http-server
```

Ứng dụng sẽ truy cập qua:

```text
http://EXTERNAL_IP:8000
```

---

## Bước 13: Tạo SSH Key cho GitHub Actions

Trên máy local:

```bash
ssh-keygen -t ed25519 -C "github-actions"
```

Copy public key:

```bash
cat ~/.ssh/id_ed25519.pub
```

Thêm vào VM:

```bash
mkdir -p ~/.ssh
nano ~/.ssh/authorized_keys
```

Paste key vào file.

Lấy private key:

```bash
cat ~/.ssh/id_ed25519
```

---

## Bước 14: Thêm GitHub Secrets

GitHub -> Settings -> Secrets and variables -> Actions

Tạo các secrets:

- GCP_PROJECT_ID
- GCP_SA_KEY
- VM_HOST
- VM_USER
- SSH_PRIVATE_KEY

### GCP_SA_KEY

1. IAM & Admin -> Service Accounts
2. Tạo service account
3. Gán quyền:
   - Artifact Registry Writer
4. Create key (JSON)
5. Copy toàn bộ nội dung JSON vào secret.

---

## Bước 15: GitHub Actions Workflow

Tạo file `.github/workflows/deploy.yml`

```yaml
name: Deploy to Google Cloud

on:
  push:
    branches:
      - main

env:
  REGION: asia-southeast1
  REPOSITORY: ai-repo
  IMAGE_NAME: myapp

jobs:
  deploy:
    runs-on: ubuntu-latest

    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Authenticate GCP
        uses: google-github-actions/auth@v2
        with:
          credentials_json: ${{ secrets.GCP_SA_KEY }}

      - name: Setup gcloud
        uses: google-github-actions/setup-gcloud@v2

      - name: Configure Docker
        run: gcloud auth configure-docker ${{ env.REGION }}-docker.pkg.dev --quiet

      - name: Build Docker Image
        run: |
          docker build -t ${{ env.REGION }}-docker.pkg.dev/${{ secrets.GCP_PROJECT_ID }}/${{ env.REPOSITORY }}/${{ env.IMAGE_NAME }}:latest .

      - name: Push Docker Image
        run: |
          docker push ${{ env.REGION }}-docker.pkg.dev/${{ secrets.GCP_PROJECT_ID }}/${{ env.REPOSITORY }}/${{ env.IMAGE_NAME }}:latest

      - name: Deploy on VM
        uses: appleboy/ssh-action@v1.2.0
        with:
          host: ${{ secrets.VM_HOST }}
          username: ${{ secrets.VM_USER }}
          key: ${{ secrets.SSH_PRIVATE_KEY }}
          script: |
            gcloud auth configure-docker asia-southeast1-docker.pkg.dev --quiet
            cd ~/app
            docker compose pull
            docker compose up -d
            docker image prune -f
```

---

## Bước 16: Push code lên GitHub

```bash
git add .
git commit -m "Add CI/CD"
git push origin main
```

GitHub Actions sẽ tự động:
1. Build image
2. Push lên Artifact Registry
3. SSH vào VM
4. Pull image mới
5. Restart container

---

## Bước 17: Kiểm tra

GitHub -> Actions -> xem workflow.

Truy cập:

```text
http://EXTERNAL_IP:8000
```

---

## Bước 18: Thiết lập Nginx + HTTPS (khuyến nghị)

Cài:
- Nginx
- Certbot
- Let's Encrypt

Domain:
- api.yourdomain.com

Proxy tới:
- localhost:8000

---

## Cấu trúc thư mục khuyến nghị

```text
project/
├── .github/workflows/deploy.yml
├── Dockerfile
├── docker-compose.yml
├── requirements.txt
└── main.py
```

---

## Quy trình sau này

Mỗi lần cập nhật:

```bash
git add .
git commit -m "update"
git push origin main
```

Hệ thống sẽ tự động deploy.

---

## Tóm tắt

- Google Cloud VM = server
- Docker = đóng gói ứng dụng
- Artifact Registry = lưu Docker image
- GitHub Actions = CI/CD
- SSH = kết nối tới VM
- Docker Compose = chạy container

Kết quả cuối cùng: chỉ cần `git push origin main` là ứng dụng tự động được deploy lên server.
