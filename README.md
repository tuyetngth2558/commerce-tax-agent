# Scaify (A20-App-072)

Scaify là lớp pre-accounting AI giúp người bán online và đơn vị kế toán dịch vụ đối soát doanh thu, trích xuất chứng cứ giao dịch và chuẩn bị dữ liệu đáng tin trước khi vào kế toán hoặc kê khai thuế.

## Định vị

- Không phải phần mềm kế toán đầy đủ
- Không phải POS hay nền tảng thanh toán tích hợp
- Tập trung vào dữ liệu rời rạc ngoài hệ thống: CSV, Excel, ảnh chụp, PDF, screenshot, sao kê, chứng cứ trong chat
- Mục tiêu là làm sạch, đối soát và giải thích dữ liệu trước khi chuyển sang kế toán hoặc tư vấn thuế

## Giá trị cốt lõi

- Phát hiện chênh lệch sớm giữa file doanh thu và chứng cứ
- OCR/VLM giúp trích xuất dữ liệu từ chứng từ phi cấu trúc
- Cảnh báo và ước tính thuế được giải thích bằng ngôn ngữ dễ hiểu
- Luồng chỉnh sửa có log để giữ truy vết
- Có thể mở rộng từ người bán lẻ sang workspace cho kế toán dịch vụ

## Khách hàng mục tiêu

- Người bán online nhỏ
- Hộ kinh doanh bán qua Facebook, Zalo, Instagram, TikTok, website cá nhân
- Cá nhân cung cấp dịch vụ nhận chuyển khoản và lưu chứng cứ thủ công
- Kế toán dịch vụ cần đầu vào sạch hơn trước khi lập hồ sơ

## Nên đọc docs theo thứ tự nào?

Mục lục và bảng thứ tự đầy đủ nằm trong **[`docs/README.md`](./docs/README.md)**. Tóm tắt luồng hiểu sản phẩm:

1. [`docs/01-bao-cao-nghien-cuu-tong-quan-scaify.md`](./docs/01-bao-cao-nghien-cuu-tong-quan-scaify.md) — bối cảnh, persona, competitor, tóm tắt PRD trong báo cáo nghiên cứu.
2. [`docs/02-prd.md`](./docs/02-prd.md) — PRD đầy đủ (problem, user stories, MoSCoW, hypotheses, timeline, nguồn trích dẫn).
3. [`docs/03-scope-non-payment-platform.md`](./docs/03-scope-non-payment-platform.md) — scope non-payment (không thanh toán tích hợp).
4. [`docs/04-system-architecture.md`](./docs/04-system-architecture.md) — kiến trúc & luồng dữ liệu.
5. Tiếp theo: `05`–`11` (database, vision, competitor, commercialization, retention, legal, RAG) và `12`–`14` trong `docs/explain_tax_new_scope/` — xem bảng trong `docs/README.md`.
6. **[`docs/pitch_deck_complete.md`](./docs/pitch_deck_complete.md)** — pitch hợp nhất: **Phần A** (slide 1–12) + **Phần B** (8 trụ, số liệu PRD, đối thủ, định giá, CTA).

**Nếu chỉ có ~15 phút:** `docs/01-...` → `docs/02-...` → `docs/03-...` → `docs/04-...`.

**Văn bản luật (phụ lục):** [`docs/data_phapluat_thue/`](./docs/data_phapluat_thue/) (`01-` … `07-`).

**Go-to-market:** [`docs/go-to-market/README.md`](./docs/go-to-market/README.md)

---

## Chạy local — tổng quan kỹ thuật

Repo gồm **3 dịch vụ** khi chạy local:

| Dịch vụ | Công nghệ | Port | URL mặc định |
|---------|-----------|------|--------------|
| **Frontend** | React 19 + Vite | 3000 | http://localhost:3000 |
| **Backend API** | FastAPI | 8000 | http://localhost:8000/docs |
| **RAG API** | FastAPI (chat pháp lý) | 8001 | http://localhost:8001/docs |

Frontend dev dùng **Vite proxy**: `/api` → backend, `/rag` → RAG (không cần cấu hình CORS trên máy dev).

---

## Yêu cầu hệ thống

| Công cụ | Phiên bản khuyến nghị |
|---------|------------------------|
| **Python** | 3.11+ |
| **Node.js** | 20+ |
| **npm** | đi kèm Node |
| **Git** | bất kỳ bản ổn định |

**Dịch vụ bên ngoài** (cần tài khoản / key trước khi chạy đầy đủ tính năng):

- **MongoDB Atlas** — đăng nhập, shop, lưu job (bắt buộc cho auth & dashboard)
- **OpenAI** — LLM + OCR/VLM (`DEFAULT_*`, `OCR_*`)
- **Pinecone** + **Jina** — RAG chat & tìm kiếm pháp lý
- **Google Cloud Storage** (khuyến nghị) — lưu file upload production-like
- **SMTP Gmail** (tuỳ chọn) — quên mật khẩu

---

## Cài đặt lần đầu

### 1. Clone repository

```bash
git clone https://github.com/a20-ai-thuc-chien/A20-App-072.git
cd A20-App-072
```

### 2. Python virtual environment + dependencies

**Windows (PowerShell):**

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

**macOS / Linux:**

```bash
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

> Lần cài đầu có thể mất vài phút (PyMuPDF, sentence-transformers, …).

### 3. Frontend dependencies

```bash
cd ui
npm install
cd ..
```

### 4. Biến môi trường

```bash
cp .env.example .env
```

Mở `.env` ở **thư mục gốc** và điền ít nhất:

| Biến | Mô tả |
|------|--------|
| `MONGO_URI`, `MONGO_DB_NAME` | MongoDB Atlas |
| `DEFAULT_API_KEY`, `DEFAULT_BASE_URL`, `DEFAULT_MODEL_ID` | LLM chính |
| `OCR_API_KEY`, `OCR_BASE_URL`, `OCR_MODEL_ID` | Trích xuất chứng từ (VLM) |
| `PINECONE_API_KEY`, `PINECONE_INDEX_NAME` | Vector DB RAG |
| `JINA_API_KEY` | Rerank RAG |
| `GCS_BUCKET_NAME` + `GOOGLE_APPLICATION_CREDENTIALS` | Upload file (đường dẫn file JSON service account) |

Tuỳ chọn: `SMTP_*`, `LANGSMITH_*`, `FRONTEND_URL=http://localhost:3000`.

**Frontend (`ui/`):** thường **không cần** file `.env` riêng khi dev — Vite proxy mặc định trỏ `127.0.0.1:8000` và `127.0.0.1:8001`. Nếu cần, tham khảo `ui/.env.example`.

### 5. Git hooks (một lần, tuỳ chọn — dự án khóa học)

```bash
bash scripts/setup_hooks.sh
```

Chi tiết AI logging: [AGENTS.md](./AGENTS.md).

---

## Chạy local (khuyến nghị)

### Windows — một lệnh

Từ thư mục gốc repo (đã có `venv` và đã `pip install`):

```powershell
.\start.ps1
```

Script mở **3 cửa sổ PowerShell**: Backend (:8000), RAG (:8001), UI (:3000).

**Tuỳ chọn:**

```powershell
.\start.ps1 -NoUI      # Chỉ backend + RAG
.\start.ps1 -RagOnly    # Chỉ RAG API
```

**Dừng toàn bộ:**

```powershell
.\stop.ps1
```

### macOS / Linux — chạy thủ công (3 terminal)

**Terminal 1 — Backend:**

```bash
source venv/bin/activate
uvicorn src.api.app:app --host 0.0.0.0 --port 8000 --reload --reload-dir src
```

**Terminal 2 — RAG:**

```bash
source venv/bin/activate
uvicorn src.api.api_rag.app:app --host 0.0.0.0 --port 8001 --reload --reload-dir src
```

**Terminal 3 — Frontend:**

```bash
cd ui
npm run dev
```

### Kiểm tra sau khi chạy

| Kiểm tra | URL |
|----------|-----|
| Backend health | http://localhost:8000/api/health |
| Swagger Backend | http://localhost:8000/docs |
| RAG health | http://localhost:8001/rag/health |
| Giao diện | http://localhost:3000 |

Luồng thử nhanh trên UI: **Đăng ký / Đăng nhập** → tạo shop → **Upload** CSV và/hoặc ảnh-PDF hóa đơn → xem kết quả thuế & cảnh báo. Chat pháp lý (bot) cần RAG service + Pinecone + Jina đang chạy.

---

## Dữ liệu test

File mẫu CSV/PNG nằm trong `testcase/`. Hướng dẫn tạo và kỳ vọng kết quả:

- [testcase/TEST_DATA_GUIDE.md](./testcase/TEST_DATA_GUIDE.md)

Ví dụ CSV happy path: `testcase/csv/revenue_match.csv`, `testcase/csv/happy_case_goods_2026_04.csv`.

---

## Chạy bằng Docker (tuỳ chọn)

Cần file `.env` đầy đủ và (nếu dùng GCS) mount service account theo `docker-compose.yml`.

```bash
docker compose up -d --build
```

UI production-like qua Nginx port **80** (không phải 3000). Chi tiết deploy VM: [docs/DEPLOY_GCP.md](./docs/DEPLOY_GCP.md).

---

## Cấu trúc thư mục

```
├── ui/                 # React + Vite (frontend)
├── src/
│   ├── api/            # FastAPI backend + RAG app
│   ├── sub_agent/      # CSV, OCR, tax agents
│   └── rag/            # RAG ingest, search, generation
├── testcase/           # CSV/PNG mẫu cho pipeline
├── docs/               # PRD, kiến trúc, deploy GCP
├── start.ps1           # Khởi động local (Windows)
├── stop.ps1            # Dừng port 3000, 8000, 8001
├── requirements.txt
├── .env.example
└── docker-compose.yml
```

---

## Tài liệu thêm

- Mục lục docs: [docs/README.md](./docs/README.md)
- Kiến trúc hệ thống: [docs/04-system-architecture.md](./docs/04-system-architecture.md)
- Deploy GCP: [docs/DEPLOY_GCP.md](./docs/DEPLOY_GCP.md)

---

## Xử lý lỗi thường gặp

| Triệu chứng | Gợi ý |
|-------------|--------|
| `start.ps1` báo không có `venv` | Chạy lại bước `python -m venv venv` và `pip install -r requirements.txt` |
| UI: "Không kết nối được backend" | Backend :8000 chưa chạy hoặc bị firewall; kiểm tra http://localhost:8000/api/health |
| Chat RAG không stream | RAG :8001 chưa chạy; kiểm tra `PINECONE_*`, `JINA_API_KEY` |
| Upload/OCR lỗi | Kiểm tra `OCR_API_KEY` và quota OpenAI |
| Đăng nhập / DB lỗi | Kiểm tra `MONGO_URI`; Atlas cho phép IP máy bạn (hoặc `0.0.0.0/0` khi dev) |
| Port đã bị chiếm | Windows: `.\stop.ps1`; hoặc tắt process đang LISTEN trên 3000/8000/8001 |

**Lưu ý:** Backend lưu trạng thái job upload **trong RAM** (`session_store`) — restart backend sẽ mất job đang `processing`; upload lại nếu cần.
