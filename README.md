# Scaify

Scaify là lớp tiền kế toán dùng AI để đối soát doanh thu, trích xuất chứng cứ giao dịch và chuẩn bị dữ liệu đáng tin trước khi đi vào kế toán hoặc kê khai thuế.

## Định vị

- Không phải phần mềm kế toán đầy đủ
- Không phải POS hay nền tảng bán hàng đa kênh
- Tập trung vào dữ liệu rời rạc ngoài hệ thống: CSV, Excel, ảnh chụp, PDF, screenshot, sao kê, chứng cứ trong chat
- Mục tiêu là làm sạch, đối soát và giải thích dữ liệu trước khi chuyển sang kế toán hoặc tư vấn thuế

## Giá trị cốt lõi

- Người bán không cần thay đổi toàn bộ quy trình bán hàng hiện tại
- Hệ thống phát hiện chênh lệch sớm giữa file doanh thu và chứng cứ
- OCR/VLM giúp trích xuất dữ liệu từ chứng từ phi cấu trúc
- Cảnh báo và ước tính thuế được giải thích bằng ngôn ngữ dễ hiểu
- Luồng chỉnh sửa có log để giữ truy vết

## Khách hàng mục tiêu

- Người bán online nhỏ
- Hộ kinh doanh bán qua Facebook, Zalo, Instagram, TikTok, website cá nhân
- Cá nhân cung cấp dịch vụ nhận chuyển khoản và lưu chứng cứ thủ công
- Kế toán dịch vụ cần đầu vào sạch hơn trước khi lập hồ sơ

## Nên đọc docs theo thứ tự nào?

Mục lục và bảng thứ tự đầy đủ nằm trong **[`docs/README.md`](./docs/README.md)** (thư mục `docs/`). Tóm tắt luồng hiểu sản phẩm:

1. [`docs/01-bao-cao-nghien-cuu-tong-quan-scaify.md`](./docs/01-bao-cao-nghien-cuu-tong-quan-scaify.md) — bối cảnh, persona, competitor, tóm tắt PRD trong báo cáo nghiên cứu.
2. [`docs/02-prd.md`](./docs/02-prd.md) — PRD đầy đủ (problem, user stories, MoSCoW, hypotheses, timeline, nguồn trích dẫn).
3. [`docs/03-scope-non-payment-platform.md`](./docs/03-scope-non-payment-platform.md) — scope non-payment (không thanh toán tích hợp).
4. [`docs/04-system-architecture.md`](./docs/04-system-architecture.md) — kiến trúc & luồng dữ liệu.
5. Tiếp theo: `05`–`11` (database, vision, competitor, commercialization, retention, legal, RAG) và `12`–`14` trong `docs/explain_tax_new_scope/` — xem bảng trong `docs/README.md`.
6. **[`docs/pitch_deck_complete.md`](./docs/pitch_deck_complete.md)** — pitch hợp nhất: **Phần A** (slide 1–12) + **Phần B** (8 trụ, số liệu PRD, đối thủ, định giá, CTA).

**Nếu chỉ có ~15 phút:** `docs/01-...` → `docs/02-...` → `docs/03-...` → `docs/04-...`.

**Văn bản luật (phụ lục):** [`docs/data_phapluat_thue/`](./docs/data_phapluat_thue/) (`01-` … `07-`).


## Chạy local dev

```bash
docker compose up --build
```

Sau khi chạy:
- UI: `http://localhost:3000`
- Backend: `http://localhost:8000`
- RAG: `http://localhost:8001`

## Chạy production

```bash
docker compose -f docker-compose.production.yml up -d --build
```

Hoặc deploy trên VM GCP:

```bash
sudo bash deploy/gcp/nipio/setup.sh
```

Nếu VM có public IP `35.198.225.24`, URL chuẩn là:

- `https://a20-app-072.35.198.225.24.nip.io`
- `https://a20-app-072.35.198.225.24.sslip.io`

Luôn mở bằng `https://` để tránh cảnh báo "Not secure".

## Cấu trúc chính

- `ui/`: frontend React + Vite
- `src/`: backend FastAPI + RAG API
- `docker/`: Dockerfile và Nginx config cho production
- `deploy/gcp/nipio/`: script deploy trên VM GCP với URL cố định
- `docs/`: tài liệu sản phẩm; file chính có tiền tố `NN-` theo thứ tự đọc (xem [`docs/README.md`](./docs/README.md))

## Ghi chú

- `docker-compose.yml` + `docker-compose.override.yml` dùng cho dev
- `docker-compose.production.yml` dùng cho deploy
- URL `nip.io` / `sslip.io` là hostname theo IP, không phải tunnel tạm
