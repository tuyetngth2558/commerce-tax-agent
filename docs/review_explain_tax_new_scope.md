# Đánh giá tính hợp lý của `docs/explain_tax_new_scope/` theo scope mới

**Ngày:** 10/05/2026
**Mục đích:** Đánh giá 3 file trong thư mục `docs/explain_tax_new_scope/` dựa trên:
- Scope mới: nền tảng **không có chức năng thanh toán**, không settlement/withholding/offset
- Tài liệu yêu cầu: `docs/changes_for_new_target.md`
- Phân tích trước: `docs/assessment_scope_change_non_payment_platform.md`
- Code hiện tại: backend pipeline, UI, API routes

---

## Tổng quan

Thư mục `docs/explain_tax_new_scope/` gồm 3 file:

| File | Dung lượng | Nội dung chính |
|------|-----------|----------------|
| `tax_logic_new_scope.md` | 387 dòng | Logic xử lý dữ liệu, chuẩn hóa, đối soát, ngưỡng 1 tỷ, công thức doanh thu thuần |
| `alert_rules_new_scope.md` | 356 dòng | 13 rule alert, ngưỡng, output, mapping với UI |
| `explain_and_editable_fields.md` | 328 dòng | Cấu trúc Explain, editable fields, warning mapping, prompt mẫu |

---

## Kết luận chung: ✅ 9/10 — Rất tốt, nhất quán với scope mới

Cả 3 file đều **đúng hướng, nhất quán với scope mới** (non-payment platform). Không còn đề cập đến settlement, withholding, offset, chứng từ khấu trừ. Nội dung tập trung vào đối soát đa nguồn, cảnh báo lệch, ngưỡng 1 tỷ, chuẩn bị hồ sơ.

Dưới đây là đánh giá chi tiết từng file.

---

## 1. Đánh giá `tax_logic_new_scope.md` — ✅ Rất tốt

### Điểm đúng (✅)

| Mục | Nhận xét |
|-----|----------|
| **Ngưỡng 1 tỷ** (dòng 196-206) | Đúng: `1.000.000.000 đồng/năm` theo Nghị định 1-41/2026 ✅ |
| **Doanh thu thuần** (dòng 222-226) | Đúng: platform_fees không được tính vào giảm trừ. Công thức: `revenue_raw - refunds - trade_discounts - payment_discounts - promotions` ✅ |
| **Không dùng settlement/withholding/offset** (dòng 172-178) | Rõ ràng: "OCR không còn dùng để đọc chứng từ khấu trừ, lấy tax_withheld_*, tính offset" ✅ |
| **Phiên bản đầu vào CSV** (dòng 14-26) | Schema đúng scope mới: date, revenue, platform, period, industry — không có platform_fees/refunds bắt buộc ✅ |
| **Chứng cứ giao dịch OCR** (dòng 28-44) | Đúng: document_category, amount, revenue, confidence, needs_review ✅ |
| **Phân loại chứng từ** (dòng 31) | Có `document_category` — phân loại đúng (sales_invoice, return_document, deduction_document, transaction_screenshot) ✅ |
| **Editable fields** (dòng 290-331) | Đúng: chỉ sửa dữ liệu gốc, không sửa output đã tính ✅ |

### Điểm cần lưu ý (⚠️)

| Dòng | Vấn đề | Mức độ |
|------|--------|--------|
| 204 | "Dưới 1 tỷ → Không phát sinh nghĩa vụ thuế GTGT và TNCN" — **Chưa chính xác tuyệt đối**. HKD vẫn có thể phát sinh nghĩa vụ nếu đã đăng ký thuế hoặc thuộc diện chịu thuế khác. Nên thêm: "với điều kiện hộ chưa đăng ký nộp thuế theo diện khác" | 🟡 Nhỏ — chỉ là wording |
| 222-226 | Công thức tính net_revenue có `trade_discounts`, `payment_discounts`, `promotions` nhưng **không chỉ rõ các field này lấy từ đâu** (CSV? user nhập tay?). Cần bổ sung nguồn dữ liệu cho các field giảm trừ | 🟠 Vừa |
| 5-7 | "sau khi chốt scope" — hơi tối nghĩa, nên nói rõ "sau khi chốt target là nền tảng không có chức năng thanh toán" | 🟡 Nhỏ |

---

## 2. Đánh giá `alert_rules_new_scope.md` — ✅ Rất tốt

### Điểm đúng (✅)

| Mục | Nhận xét |
|-----|----------|
| **Ngưỡng cảnh báo** (dòng 27-28) | `>= 800tr` → WARNING, `>= 1 tỷ` → WARNING+explain. Đúng với Nghị định 1-41/2026 ✅ |
| **Rule lệch dữ liệu** (dòng 19) | `RULE_RECON_DISCREPANCY`: `>= 5M hoặc >= 5%` — ngưỡng hợp lý ✅ |
| **OCR confidence** (dòng 21) | `RULE_VLM_CONFIRM` và `RULE_VLM_BLOCK` — phân loại đúng mức tin cậy ✅ |
| **Phân loại chứng từ** (dòng 24-25) | `RULE_RETURN_DOCUMENT` và `RULE_DEDUCTION_DOCUMENT` — đúng scope mới ✅ |
| **Không có rule settlement/withholding** (toàn bộ) | Không còn `RULE_WITHHOLDING_MISMATCH`, `RULE_SETTLEMENT_DELAY`... ✅ |
| **Mapping UI** (dòng 257-312) | BLOCK/CONFIRM/WARNING/INFO mapping rõ ràng, kèm hành động UI ✅ |
| **Backward compatibility** (dòng 327-342) | Đề cập đến việc xử lý field legacy — rất thực tế ✅ |

### Điểm cần lưu ý (⚠️)

| Dòng | Vấn đề | Mức độ |
|------|--------|--------|
| 27-28 | Dùng **2 mức WARNING** cho ngưỡng: `>= 800tr` WARNING, `>= 1 tỷ` WARNING + explain. Theo `changes_for_new_target.md`, nên dùng 3 mức: **OK (<80%), CONFIRM (80-100%), WARNING (>100%)**. File này dùng WARNING cho cả 2, khác với yêu cầu | 🟠 Vừa — cần thống nhất |
| 14 | `RULE_NO_CSV_DATA` description "CSV rỗng hoặc không parse được" — nhưng scope mới có thể user muốn **nhập tay** doanh thu tháng (như nice-to-have trong PRD). Cần thêm cho phép trường hợp không có CSV | 🟡 Nhỏ |
| 99-101 | Ngưỡng lệch `5_000_000` hoặc `5%` — cần làm rõ đơn vị (VND) và % của CSV hay evidence | 🟡 Nhỏ |
| 173-201 | `RULE_RETURN_DOCUMENT` và `RULE_DEDUCTION_DOCUMENT` là INFO — nhưng nếu không có dữ liệu đối soát thì có thể cần CONFIRM thay vì INFO | 🟡 Nhỏ |

---

## 3. Đánh giá `explain_and_editable_fields.md` — ✅ Rất tốt

### Điểm đúng (✅)

| Mục | Nhận xét |
|-----|----------|
| **Phạm vi Explain** (dòng 10-16) | Xác định rõ "không thay thế kế toán, không khẳng định số thuế chính thức" ✅ |
| **Các nhóm cần giải thích** (dòng 40-98) | 5 nhóm: ngưỡng 1 tỷ, lệch doanh thu, confidence thấp, thiếu dữ liệu, document_category — đầy đủ và logic ✅ |
| **Document category mapping** (dòng 92-98) | 5 loại + giải thích từng loại — rất chi tiết ✅ |
| **Editable fields** (dòng 102-163) | Phân loại rõ: CSV fields, OCR fields, deduction fields. Không cho sửa output đã tính ✅ |
| **Cấu trúc response** (dòng 168-206) | 4 phần: TÓM TẮT, CHI TIẾT, DỮ LIỆU ĐÃ DÙNG, HÀNH ĐỘNG ĐỀ XUẤT — rõ ràng, khả thi ✅ |
| **Prompt mẫu** (dòng 295-316) | Prompt ngắn gọn, đúng scope, có hướng xử lý khi thiếu ngữ cảnh ✅ |
| **Tích hợp UI** (dòng 279-290) | Gắn với Upload và Hồ sơ/Chứng từ — thực tế ✅ |

### Điểm cần lưu ý (⚠️)

| Dòng | Vấn đề | Mức độ |
|------|--------|--------|
| 49-53 | Ví dụ explain cho vượt ngưỡng: "Doanh thu gộp = X, quy đổi 12 tháng = Y" — **thiếu công thức annualized** `(X / số_tháng) × 12`. Nên thêm dòng giải thích cách annualized | 🟡 Nhỏ |
| 110-117 | Editable fields cho CSV: `revenue_raw` — file này dùng `revenue_raw` nhưng `tax_logic_new_scope.md` dùng `revenue`. **Không nhất quán** về tên field | 🟠 Vừa |
| 123 | `document_category` — danh sách gồm `sales_invoice, return_document, deduction_document, transaction_screenshot, unknown`. **Khớp** với `alert_rules_new_scope.md` ✅ | — |
| 140-143 | `trade_discounts`, `payment_discounts`, `promotions` — **giống** `tax_logic_new_scope.md` về field names ✅ | — |
| 148-163 | Không cho sửa output: `estimated_tax`, `annualized_revenue`, `payable_tax`, `risk_level`, `compliance_score` — đúng logic ✅ | — |

---

## 4. Kiểm tra consistency giữa 3 file

| Chủ đề | tax_logic | alert_rules | explain_fields | Kết luận |
|--------|-----------|-------------|----------------|----------|
| **Ngưỡng 1 tỷ** | ✅ 1_000_000_000 | ✅ 800tr → 1 tỷ | ✅ 800tr → 1 tỷ | Nhất quán |
| **net_revenue** | ✅ revenue_raw - refunds - deductions | N/A | N/A | OK |
| **Document categories** | ✅ 5 loại | ✅ 5 loại | ✅ 5 loại | **Nhất quán** |
| **Editable fields** | ✅ Section 8 | N/A | ✅ Section 3 | **Nhất quán** |
| **No settlement/withholding** | ✅ Rõ ràng | ✅ Không có rule cũ | ✅ Prompt loại trừ | **Nhất quán** |
| **Tên field: revenue** | Dùng `revenue` (dòng 18, 40) | Dùng `csv_revenue` (dòng 19) | Dùng `revenue_raw` (dòng 110) | **⚠️ Không nhất quán** |
| **Cảnh báo ngưỡng** | 80% → gần, 100% → vượt | 800tr → WARNING, 1 tỷ → WARNING+explain | 80% → gần, 100% → vượt | ⚠️ alert_rules dùng 2 mức WARNING, khác với 3 mức OK/CONFIRM/WARNING |

---

## 5. So sánh với yêu cầu từ `docs/changes_for_new_target.md`

| Yêu cầu từ changes_for_new_target | Trạng thái trong explain_tax_new_scope | Ghi chú |
|------------------------------------|----------------------------------------|---------|
| Ngưỡng 500tr → 1 tỷ | ✅ Đã cập nhật cả 3 file | — |
| net_revenue bỏ platform_fees | ✅ `tax_logic_new_scope.md` dòng 222-226 | — |
| Bỏ offset thuế khấu trừ | ✅ Cả 3 file không dùng offset | — |
| Bổ sung giảm trừ (discounts, promotions) | ✅ `tax_logic_new_scope.md` có `trade_discounts`, `payment_discounts`, `promotions` | Nhưng **chưa chỉ rõ nguồn dữ liệu** cho các field này |
| Phân loại chứng từ khi upload | ✅ Cả 3 file đều có document_category | — |
| Cập nhật warning messages | ✅ `alert_rules_new_scope.md` thay thế hoàn toàn rule cũ | — |
| Thêm nhập tay doanh thu | ❌ **Chưa đề cập** | Cả 3 file đều giả định có CSV |
| CSV schema mới (không platform_fees) | ✅ `tax_logic_new_scope.md` dòng 14-26 | — |
| Explain Tax theo scope mới | ✅ `explain_and_editable_fields.md` rất chi tiết | — |

---

## 6. So sánh với assessment trước (`assessment_scope_change_non_payment_platform.md`)

| Điểm yếu cũ | Đã khắc phục trong explain_tax_new_scope? | Trạng thái |
|-------------|-------------------------------------------|------------|
| Thiếu ngưỡng 1 tỷ | ✅ Cả 3 file đều dùng ngưỡng 1 tỷ | **Đã khắc phục** |
| "Nguồn tiền" mơ hồ | ✅ Đã định nghĩa rõ: chứng cứ giao dịch là ảnh/PDF upload | **Đã khắc phục** |
| Thiếu nhập tay | ❌ Chưa có option nhập tay | **Chưa khắc phục** |
| Thiếu giảm trừ | ✅ Đã có `trade_discounts`, `payment_discounts`, `promotions` | **Đã khắc phục** |
| source_channel tự động detect | ✅ Đã chuyển thành `platform` trong CSV và không yêu cầu OCR detect | **Đã khắc phục** |
| Thiếu document_category | ✅ Cả 3 file đều có document_category | **Đã khắc phục** |

---

## 7. Đề xuất cải thiện

### 🔴 Quan trọng (nên sửa)

1. **Thống nhất tên field `revenue` giữa các file**
   - `tax_logic_new_scope.md`: `revenue`
   - `alert_rules_new_scope.md`: `csv_revenue`, `evidence_revenue`
   - `explain_and_editable_fields.md`: `revenue_raw`
   - → **Đề xuất**: dùng `revenue` cho CSV và `evidence_revenue` cho OCR

2. **Thống nhất mức cảnh báo ngưỡng**
   - `alert_rules_new_scope.md` dùng 2 mức WARNING
   - Yêu cầu từ `changes_for_new_target.md` dùng 3 mức: OK/CONFIRM/WARNING
   - → **Đề xuất**: thống nhất theo 3 mức: OK (<80%), CONFIRM (80-100%), WARNING (>100%)

### 🟠 Nên làm

3. **Bổ sung option nhập tay** (không cần CSV)
   - Cả 3 file đều giả định có CSV
   - PRD nice-to-have có "Nhập tay doanh thu"
   - → **Đề xuất**: thêm 1 section về trường hợp user nhập tay (manual input)

4. **Chỉ rõ nguồn dữ liệu cho các field giảm trừ**
   - `trade_discounts`, `payment_discounts`, `promotions` được đề cập nhưng không nói lấy từ đâu
   - → **Đề xuất**: thêm dòng: "các field giảm trừ do user nhập riêng hoặc từ CSV có cột tương ứng"

### 🟡 Nên bổ sung

5. **Thêm công thức annualized** trong explain example (explain_and_editable_fields.md dòng 49-53)
6. **Làm rõ đơn vị ngưỡng** — thêm "VND" trong alert_rules (dòng 99-101)
7. **Thêm disclaimer chính xác hơn** về ngưỡng 1 tỷ (tax_logic_new_scope.md dòng 204)

---

## 8. Tổng hợp

### Điểm mạnh

- **Scope nhất quán**: cả 3 file đều tập trung vào non-payment platform ✅
- **Không còn scope cũ**: không settlement, withholding, offset ✅
- **Document category đầy đủ**: 5 loại, mapping rõ ràng ✅
- **Explain có cấu trúc**: 4 phần rõ ràng, có prompt mẫu ✅
- **Editable fields đúng**: chỉ sửa dữ liệu gốc, không sửa output ✅
- **Alert rules chi tiết**: 13 rule, có ngưỡng, có mapping UI ✅
- **Backward compatibility**: có đề cập xử lý field legacy ✅

### Điểm yếu còn lại

1. ⚠️ **Thiếu option nhập tay** — cả 3 file đều giả định có CSV
2. ⚠️ **Thiếu nguồn dữ liệu cho field giảm trừ** — chưa chỉ rõ lấy từ đâu
3. ⚠️ **Tên field `revenue` không nhất quán** giữa các file
4. ⚠️ **Mức cảnh báo ngưỡng chưa thống nhất** — 2 mức vs 3 mức

### Khuyến nghị

> **3 file trong `docs/explain_tax_new_scope/` đã hoàn thành tốt mục tiêu document hóa scope mới.**
> Các điểm thiếu sót đều nhỏ và dễ sửa. Nên ưu tiên: (1) thống nhất tên field, (2) thống nhất mức cảnh báo, (3) bổ sung option nhập tay.

**Điểm tổng thể: 9/10**
