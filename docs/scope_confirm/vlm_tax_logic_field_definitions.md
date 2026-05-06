# Tax Logic Field Definitions vlm v1

Trong luồng hiện tại:
- CSV settlement là nguồn doanh thu chính
- VLM/document understanding là nguồn trích xuất thông tin từ ảnh/PDF chứng từ
- `tax_withheld_*` là phần thuế đã khấu trừ tại nguồn

## 1. Input fields

### 1.1 CSV settlement

- `seller_id`: mã định danh người bán
- `period`: kỳ báo cáo, định dạng `YYYY-MM`
- `industry`: nhóm ngành nội bộ, ví dụ `goods`, `services`, `manufacturing`, `transport`
- `platform_name`: tên sàn TMĐT
- `revenue_raw`: doanh thu gộp
- `platform_fees`: phí sàn
- `refunds`: khoản hoàn trả / hoàn hàng

### 1.2 VLM document fields

- `document_id`: mã tài liệu
- `document_type`: loại chứng từ chuẩn hóa
- `total_amount`: tổng tiền trích xuất từ chứng từ
- `invoice_date`: ngày chứng từ
- `tax_code`: mã số thuế nếu có
- `needs_confirmation`: có cần user xác nhận hay không
- `extraction_quality`: mức chất lượng trích xuất do backend đánh giá
- `warnings[]`: cảnh báo trích xuất

### 1.3 Withholding fields

- `tax_withheld_gtgt`: thuế GTGT đã khấu trừ tại nguồn
- `tax_withheld_tncn`: thuế TNCN đã khấu trừ tại nguồn

## 2. Derived fields

- `net_revenue = max(0, revenue_raw - platform_fees - refunds)`
- `period_months = 12` nếu kỳ không hợp lệ
- `annualized_revenue = net_revenue * (12 / period_months)`
- `is_above_threshold = annualized_revenue > 500_000_000`

## 3. Industry map

### goods
- `gtgt_rate = 1%`
- `tncn_rate_preview = 0.5%`

### services
- `gtgt_rate = 5%`
- `tncn_rate_preview = 2%`

### manufacturing
- `gtgt_rate = 3%`
- `tncn_rate_preview = 1.5%`

### transport
- `gtgt_rate = 3%`
- `tncn_rate_preview = 1.5%`

Nếu `industry` không hợp lệ, backend mặc định về `goods`.

## 4. Output fields

### 4.1 Dashboard

- `dashboard.total_revenue`: doanh thu hiển thị
- `dashboard.estimated_tax`: tổng thuế ước tính
- `dashboard.alerts_count`: số cảnh báo

### 4.2 Tax result

- `tax_result.net_revenue`
- `tax_result.annualized_revenue`
- `tax_result.is_above_threshold`
- `tax_result.gtgt_due`
- `tax_result.tncn_due`
- `tax_result.total_tax_due`
- `tax_result.tax_withheld_gtgt`
- `tax_result.tax_withheld_tncn`
- `tax_result.legal_basis`
- `tax_result.rules_applied`

### 4.3 Validation and alerts

- `validation.risk_level`
- `validation.warnings[]`
- `validation.confirmations[]`
- `validation.can_proceed`
- `alerts[]`

### 4.4 Editable fields

- `editable_fields[]` chỉ chứa input gốc có thể sửa
- không cho sửa trực tiếp các field output như `estimated_tax`, `alerts_count`, `total_revenue`

## 5. Rules

- Nếu `annualized_revenue <= 500_000_000`, thuế preview bằng 0
- Nếu `annualized_revenue > 500_000_000`, tính thuế theo `gtgt_rate` và `tncn_rate_preview`
- `gtgt_due = max(0, net_revenue * gtgt_rate - tax_withheld_gtgt)`
- `tncn_due = max(0, net_revenue * tncn_rate_preview - tax_withheld_tncn)`
- `total_tax_due = gtgt_due + tncn_due`
- Nếu backend đánh giá VLM extraction chưa đủ tin cậy, phải sinh `needs_confirmation` cho field tiền quan trọng
- Nếu CSV và VLM extraction lệch nhau quá ngưỡng, backend phải sinh warning

## 6. Implementation notes

1. **Input layer**: đọc các field gốc từ CSV / VLM / withholding.
2. **Derived layer**: tính `net_revenue`, `annualized_revenue`, `gtgt_due`, `tncn_due`.
3. **Presentation layer**: trả `dashboard`, `validation`, `alerts`, `editable_fields`.
