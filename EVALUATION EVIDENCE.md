# Evaluation Evidence

**Scaify AI** — đối soát & chuẩn bị hồ sơ thuế thông minh.

---

**Tài liệu chứng minh giai đoạn đánh giá dự án Scaify AI.** Bao gồm: báo cáo đánh giá, kết quả test, bộ câu hỏi kiểm thử / kịch bản, metrics, feedback và ảnh chứng từ test.

---

## Cấu trúc thư mục `testcase/`

Thư mục **`testcase/`** tập trung **kiểm thử tự động (pytest)** và **dữ liệu mẫu** (CSV + PNG) phục vụ pipeline đối soát / OCR / preview thuế (scope non-payment, tự ghi CSV).

| Thành phần | Đường dẫn | Vai trò |
|-------------|-----------|---------|
| Hướng dẫn dữ liệu & kịch bản pipeline | `testcase/TEST_DATA_GUIDE.md` | Mô tả schema CSV, file mẫu, kỳ vọng từng kịch bản |
| Hướng dẫn test RAG chatbot | `testcase/test_rag_chatbot_GUIDE.md` | Nhóm test RAG, lệnh chạy có/không LLM |
| File kiểm thử Python | `testcase/test_*.py` | Đơn vị / tích hợp pytest |
| Dữ liệu CSV mẫu | `testcase/csv/*.csv` | Kịch bản doanh thu, ngưỡng, mismatch, edge |
| Ảnh chứng từ OCR | `testcase/png/*.png` | Happy path, mismatch, ngưỡng, hoàn trả, khấu trừ |

---

## 1. Báo cáo đánh giá

| Nội dung | Vị trí trong repo |
|----------|-------------------|
| Tài liệu sản phẩm & phạm vi (PRD) | `docs/02-prd.md` |
| Tổng hợp pitch & chiến lược | `docs/scaify_ai_pitch_deck/pitch_deck.html` |
| Logic điểm tuân thủ (Compliance score) | `src/compliance_score.py` — kiểm chứng tại `testcase/test_compliance_score.py` |
| Hướng dẫn bộ dữ liệu & kịch bản kiểm thử pipeline | `testcase/TEST_DATA_GUIDE.md` |
| Hướng dẫn nhóm test RAG | `testcase/test_rag_chatbot_GUIDE.md` |

---

## 2. Kết quả test (tự động)

Chạy toàn bộ thư mục **`testcase/`** bằng pytest. Kết quả ghi nhận tại thời điểm cập nhật tài liệu:

- **96 passed**, **18 skipped** (tổng **114** test được collect).
- Phần **skipped** chủ yếu thuộc nhóm cần LLM / môi trường đặc thù trong `testcase/test_rag_chatbot.py` (có thể bật/tắt bằng biến môi trường; xem `test_rag_chatbot_GUIDE.md`).

Lệnh tái lập kết quả:

```bash
python -m pytest testcase -q
```

Chỉ đếm số test:

```bash
python -m pytest testcase --collect-only -q
```

---

## 3. File kiểm thử Python (`testcase/test_*.py`)

| File | Nội dung kiểm thử (tóm tắt) |
|------|-----------------------------|
| `testcase/test_compliance_score.py` | Điểm tuân thủ 0–100, penalty, band UI (`OK` / `WARNING` / `BLOCK`) đối chiếu `src/compliance_score.py` |
| `testcase/test_deductions.py` | Logic khấu trừ / kịch bản liên quan chứng từ khấu trừ |
| `testcase/test_main_pipeline.py` | Pipeline chính (luồng xử lý lõi theo test hiện có) |
| `testcase/test_rag_chatbot.py` | RAG legal chatbot: kiến thức pháp lý (mock/có LLM), prompt injection, format câu trả lời, edge cases, **HallucinationGuard**, trích dẫn / build context — tổng số case lớn; một phần class dùng `SKIP_LLM_TESTS` |

---

## 4. Bộ dữ liệu CSV (`testcase/csv/`)

| File | Ghi chú (theo `TEST_DATA_GUIDE.md` và tên file) |
|------|--------------------------------------------------|
| `happy_case_goods_2026_04.csv` | Happy path hàng hóa, dưới ngưỡng |
| `services_near_threshold_2026_04.csv` | Dịch vụ, annualized gần / đạt ngưỡng CONFIRM |
| `above_threshold_goods_2026_Q1.csv` | Hàng hóa, vượt ngưỡng annualized — WARNING |
| `revenue_mismatch_with_ocr_2026_04.csv` | CSV vs OCR lệch (kịch bản mismatch) |
| `revenue_mismatch.csv` | Kịch bản lệch doanh thu (test pipeline) |
| `revenue_match.csv` | Kịch bản khớp doanh thu (test pipeline) |
| `unknown_industry_2026_04.csv` | Ngành không map → fallback `other` |
| `zero_revenue_edge_case_2026_04.csv` | Biên doanh thu zero / edge |

Tất cả nằm dưới `testcase/csv/`.

---

## 5. Bộ câu hỏi / kịch bản kiểm thử (tổng hợp pipeline)

| Kịch bản | Dữ liệu (CSV / ảnh) | Kỳ vọng chính |
|----------|---------------------|---------------|
| Happy path — dưới ngưỡng, khớp dữ liệu | `happy_case_goods_2026_04.csv` + `invoice_happy_2026_04.png` | Đối soát khớp; không cảnh báo ngưỡng doanh thu. |
| Dịch vụ gần ngưỡng 1 tỷ | `services_near_threshold_2026_04.csv` (+ ảnh happy trong guide) | CONFIRM khi annualized ≥ 80% ngưỡng. |
| Vượt ngưỡng (hàng hóa) | `above_threshold_goods_2026_Q1.csv` | WARNING theo quy tắc annualized. |
| Lệch CSV vs OCR | `revenue_mismatch_with_ocr_2026_04.csv` + `invoice_mismatch_2026_04.png` | Phát hiện mismatch khi chênh lệch đạt ngưỡng. |
| Ngành không mapping sẵn | `unknown_industry_2026_04.csv` | Fallback ngành “other”. |
| Biên doanh thu zero / edge | `zero_revenue_edge_case_2026_04.csv` | Xử lý ổn định biên. |

Chi tiết từng test tổng hợp (Test 1–5) và upload UI: **`testcase/TEST_DATA_GUIDE.md`**.

---

## 6. Metrics

| Chỉ số | Giá trị / mô tả |
|--------|----------------|
| Số test được collect (`testcase/`) | **114** |
| Kết quả chạy đầy đủ (mặc định) | **96 passed**, **18 skipped** |
| File kiểm thử Python | 4 file: `test_compliance_score.py`, `test_deductions.py`, `test_main_pipeline.py`, `test_rag_chatbot.py` |
| File CSV mẫu | **8** file trong `testcase/csv/` |
| Ảnh PNG mẫu OCR | **5** file trong `testcase/png/` |
| Tài liện hướng dẫn | `TEST_DATA_GUIDE.md`, `test_rag_chatbot_GUIDE.md` |

---

## 7. Feedback

| Nguồn | Nội dung ghi nhận |
|-------|-------------------|
| Stakeholder / tài liệu phạm vi | Phản ánh trong `docs/03-scope-non-payment-platform.md`, `docs/explain_tax_new_scope/` và các báo cáo nghiên cứu (`docs/01-bao-cao-nghien-cuu-tong-quan-scaify.md`). |
| Vòng phản hồi từ CI / pytest | Chạy `pytest testcase` khi đổi `compliance_score`, pipeline hoặc RAG; nhóm RAG có hướng dẫn chạy từng nhóm trong `test_rag_chatbot_GUIDE.md`. |

---

## 8. Ảnh chứng từ test (`testcase/png/`)

Ảnh mẫu phục vụ kiểm thử OCR & đối soát (đường dẫn từ **gốc repo**):

| Ảnh | Xem nhanh |
|-----|-----------|
| `testcase/png/invoice_happy_2026_04.png` | ![Happy case](testcase/png/invoice_happy_2026_04.png) |
| `testcase/png/invoice_mismatch_2026_04.png` | ![Mismatch](testcase/png/invoice_mismatch_2026_04.png) |
| `testcase/png/invoice_above_threshold.png` | ![Above threshold](testcase/png/invoice_above_threshold.png) |
| `testcase/png/return_document_2026_04.png` | ![Return](testcase/png/return_document_2026_04.png) |
| `testcase/png/deduction_document_2026_04.png` | ![Deduction](testcase/png/deduction_document_2026_04.png) |

---

