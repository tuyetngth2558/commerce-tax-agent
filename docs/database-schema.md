# Database Schema Proposal (MVP - Clean Version + Notes)

Tài liệu này mô tả thiết kế database tối giản cho hệ thống tính thuế TMĐT
---

## 1. Các bảng chính (MVP)

### Core
- users
- platforms
- stores

### Nghiệp vụ thuế
- revenue_reports
- tax_deduction_documents
- tax_estimations
- reconciliation_results

### Chatbot / RAG
- rag_documents
- rag_chunks
- chatbot_messages
- user_feedback

### System
- audit_logs

---

## 2. Bảng `users`

| Cột | Kiểu dữ liệu | Ghi chú |
|---|---|---|
| id | UUID | Primary key |
| email | VARCHAR(255) | Email đăng nhập |
| password_hash | TEXT | Mật khẩu đã hash |
| full_name | VARCHAR(255) | Họ tên |
| phone | VARCHAR(30) | Số điện thoại |
| role | VARCHAR(30) | user / admin |
| status | VARCHAR(30) | active / inactive |
| created_at | TIMESTAMPTZ | Thời điểm đăng ký |
| updated_at | TIMESTAMPTZ | Lần cập nhật gần nhất |

---

## 3. Bảng `platforms`

| Cột | Kiểu dữ liệu | Ghi chú |
|---|---|---|
| id | UUID | Primary key |
| code | VARCHAR(50) | shopee, tiktok, lazada |
| name | VARCHAR(100) | Tên hiển thị |

---

## 4. Bảng `stores`

| Cột | Kiểu dữ liệu | Ghi chú |
|---|---|---|
| id | UUID | Primary key |
| user_id | UUID | FK → users |
| platform_id | UUID | FK → platforms |
| store_name | VARCHAR(255) | Tên shop |
| store_code | VARCHAR(100) | Mã shop |
| tax_code | VARCHAR(50) | Mã số thuế |
| business_type | VARCHAR(50) | individual / company |
| created_at | TIMESTAMPTZ | Ngày tạo |
| updated_at | TIMESTAMPTZ | Lần cập nhật |

---

## 5. Bảng `revenue_reports`

| Cột | Kiểu dữ liệu | Ghi chú |
|---|---|---|
| id | UUID | Primary key |
| store_id | UUID | FK → stores |
| month | INT | Tháng |
| year | INT | Năm |
| platform_name | VARCHAR(50) | Tên sàn |
| revenue_raw | NUMERIC(18,2) | Doanh thu gốc |
| platform_fees | NUMERIC(18,2) | Phí sàn |
| refunds | NUMERIC(18,2) | Hoàn tiền |
| net_revenue | NUMERIC(18,2) | Doanh thu thực nhận |
| taxable_revenue | NUMERIC(18,2) | Doanh thu tính thuế |
| source_csv_url | TEXT | Link file CSV |
| created_at | TIMESTAMPTZ | Thời điểm import |

---

## 6. Bảng `tax_deduction_documents`

| Cột | Kiểu dữ liệu | Ghi chú |
|---|---|---|
| id | UUID | Primary key |
| store_id | UUID | FK → stores |
| tax_year | INT | Năm |
| document_number | VARCHAR(100) | Số chứng từ |
| issuer_name | VARCHAR(255) | Đơn vị phát hành |
| issue_date | DATE | Ngày phát hành |
| total_revenue_on_document | NUMERIC(18,2) | Doanh thu trên chứng từ |
| deducted_tax_amount | NUMERIC(18,2) | Thuế đã khấu trừ |
| pdf_url | TEXT | Link file PDF |
| created_at | TIMESTAMPTZ | Ngày upload |

---

## 7. Bảng `tax_estimations`

| Cột | Kiểu dữ liệu | Ghi chú |
|---|---|---|
| id | UUID | Primary key |
| store_id | UUID | FK → stores |
| period_type | VARCHAR(20) | month / quarter / year |
| month | INT | Nullable |
| year | INT | Năm |
| total_revenue | NUMERIC(18,2) | Tổng doanh thu |
| estimated_tax | NUMERIC(18,2) | Thuế ước tính |
| deducted_tax_amount | NUMERIC(18,2) | Thuế đã khấu trừ |
| payable_tax | NUMERIC(18,2) | Thuế phải nộp |
| created_at | TIMESTAMPTZ | Thời điểm tính |

---

## 8. Bảng `reconciliation_results`

| Cột | Kiểu dữ liệu | Ghi chú |
|---|---|---|
| id | UUID | Primary key |
| store_id | UUID | FK → stores |
| tax_year | INT | Năm |
| revenue_from_csv | NUMERIC(18,2) | Tổng từ CSV |
| revenue_from_pdf | NUMERIC(18,2) | Tổng từ PDF |
| difference_amount | NUMERIC(18,2) | Chênh lệch |
| matched_status | VARCHAR(20) | matched / mismatched |
| created_at | TIMESTAMPTZ | Thời điểm so sánh |

---

## 9. Bảng `rag_documents`

| Cột | Kiểu dữ liệu | Ghi chú |
|---|---|---|
| id | UUID | Primary key |
| title | VARCHAR(255) | Tên tài liệu |
| document_type | VARCHAR(50) | law / circular |
| document_number | VARCHAR(100) | Số văn bản |
| issued_date | DATE | Ngày ban hành |
| effective_date | DATE | Ngày hiệu lực |
| file_url | TEXT | Link file |
| created_at | TIMESTAMPTZ | Ngày upload |

---

## 10. Bảng `rag_chunks`

| Cột | Kiểu dữ liệu | Ghi chú |
|---|---|---|
| id | UUID | Primary key |
| document_id | UUID | FK → rag_documents |
| content | TEXT | Nội dung chunk |
| embedding | VECTOR | Vector embedding |
| created_at | TIMESTAMPTZ | Ngày tạo |

---

## 11. Bảng `chatbot_messages`

| Cột | Kiểu dữ liệu | Ghi chú |
|---|---|---|
| id | UUID | Primary key |
| user_id | UUID | FK → users |
| store_id | UUID | FK → stores |
| question | TEXT | Câu hỏi |
| answer | TEXT | Câu trả lời |
| confidence_score | NUMERIC | Độ tin cậy |
| created_at | TIMESTAMPTZ | Thời điểm hỏi |

---

## 12. Bảng `user_feedback`

| Cột | Kiểu dữ liệu | Ghi chú |
|---|---|---|
| id | UUID | Primary key |
| user_id | UUID | FK → users |
| message_id | UUID | FK → chatbot_messages |
| rating | INT | 1–5 |
| comment | TEXT | Nội dung |
| created_at | TIMESTAMPTZ | Thời điểm gửi |

---

## 13. Bảng `audit_logs`

| Cột | Kiểu dữ liệu | Ghi chú |
|---|---|---|
| id | UUID | Primary key |
| actor_id | UUID | User thực hiện |
| action | VARCHAR(100) | Hành động |
| entity_type | VARCHAR(50) | Bảng |
| entity_id | UUID | ID bản ghi |
| created_at | TIMESTAMPTZ | Thời điểm |

---
**Constraint:**
```sql
UNIQUE (store_id, month, year)


