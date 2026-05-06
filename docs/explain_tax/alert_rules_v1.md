# Quy Tắc Cảnh Báo Pháp Lý v1

Mục đích: nguồn sự thật duy nhất cho alert engine v1, đồng thời làm seed để mở rộng sang RAG sau demo.

## 1. Danh sách văn bản / rule cần có trong gói data

### Bắt buộc cho alert engine v1

1. ND68/2026

- Điều 3 Khoản 1: ngưỡng 500.000.000 VND/năm
- Điều 4 Khoản 1: vượt ngưỡng thì kê khai theo quy định

2. ND117/2025

- Điều 5 Khoản 1: tỷ lệ GTGT / TNCN theo nhóm ngành
- Điều 6 Khoản 1: đã nộp qua sàn thì offset, không nộp lại phần đã khấu trừ

3. TT152/2025

- Điều 8 Khoản 1: đối soát dòng tiền, chứng từ, theo dõi tiền vào tài khoản

4. SCAI_INDUSTRY_MAP

- goods
- services
- manufacturing
- transport

5. Luật / văn bản gốc RAG trích dẫn sau này

- LAW_VAT_48_2024
- LAW_PIT_109_2025
- TT18_2026
- ND125_2020_UPD
- ND70_2025

## 2. Bảng rule chuẩn cho v1

| rule_id | mục đích | điều kiện | output | mức độ | legal_basis |
|---|---|---|---|---|---|
| RULE_THRESHOLD_NEAR_500M | cảnh báo sắp chạm ngưỡng | `annualized_revenue >= 400_000_000 and < 500_000_000` | banner vàng | high | ND68/2026 Điều 3 Khoản 1; Điều 4 Khoản 1 |
| RULE_THRESHOLD_EXCEEDED_500M | cảnh báo đã vượt ngưỡng | `annualized_revenue >= 500_000_000` | banner đỏ | high | ND68/2026 Điều 3 Khoản 1; Điều 4 Khoản 1 |
| RULE_RECON_DISCREPANCY | cảnh báo lệch dữ liệu CSV / bank / VLM | `abs_delta > 5_000_000 OR abs_delta / net_revenue > 0.05` | banner đỏ + nút giải thích | high | TT152/2025 Điều 8 Khoản 1 |
| RULE_VLM_BLOCK | chặn khi VLM cần xác nhận | `needs_confirmation = true AND extraction_quality = "poor"` | BLOCK, yêu cầu nhập tay / chụp lại | high | SCAI policy cho VLM demo |
| RULE_VLM_CONFIRM | yêu cầu xác nhận VLM | `needs_confirmation = true AND extraction_quality IN {"review", "fair"}` | CONFIRM, mở form chỉnh sửa | medium | SCAI policy cho VLM demo |
| RULE_UNKNOWN_INDUSTRY | chặn khi sai nhóm ngành | `industry not in {goods, services, manufacturing, transport}` | BLOCK | high | SCAI_INDUSTRY_MAP |
| RULE_INDUSTRY_MISMATCH | xác nhận khi category không khớp industry | `platform.category != industry` ở các case goods/services có xung đột | CONFIRM | medium | SCAI_INDUSTRY_MAP |

## 3. Tỷ lệ thuế 

| industry | GTGT | TNCN | legal_basis |
|---|---:|---:|---|
| goods | 1% | 0.5% | ND117/2025 Điều 5 Khoản 1; SCAI_INDUSTRY_MAP Điều 1 Khoản 1 |
| services | 5% | 2% | ND117/2025 Điều 5 Khoản 1; SCAI_INDUSTRY_MAP Điều 1 Khoản 2 |
| manufacturing | 3% | 1.5% | SCAI_INDUSTRY_MAP Điều 1 Khoản 3 |
| transport | 3% | 1.5% | SCAI_INDUSTRY_MAP Điều 1 Khoản 4 |

## 4. Text cảnh báo backend nên trả về

### DATA_DISCREPANCY

Title:

`Phát hiện lệch dữ liệu giữa CSV và đối soát`

Message:

`Dữ liệu doanh thu đang lệch quá ngưỡng cho phép. Vui lòng kiểm tra lại số tiền, phí sàn, hoàn trả và chứng từ liên quan trước khi chốt.`

CTA:

`Xem giải thích`

### THRESHOLD_500M_NEAR

Title:

`Doanh thu đang gần ngưỡng 500.000.000 VND`

Message:

`Shop đang ở sát ngưỡng doanh thu. Hệ thống khuyến nghị theo dõi kỳ này để tránh sai nghĩa vụ khai thuế.`

CTA:

`Xem chi tiết`

### THRESHOLD_500M_EXCEEDED

Title:

`Doanh thu đã vượt ngưỡng 500.000.000 VND`

Message:

`Hệ thống đang áp dụng nhóm quy tắc tính thuế cho mức doanh thu trên ngưỡng. Bấm vào để xem căn cứ và cách tính.`

CTA:

`Xem giải thích`

### VLM_CONFIRM

Message:

`Dữ liệu VLM cần xác nhận. Vui lòng xác nhận hoặc sửa lại trước khi chốt.`

## 5. Schema dữ liệu tối thiểu

Mỗi rule backend nên trả về:

- `rule_id`
- `type`
- `severity`
- `message`
- `legal_basis`
- `source_fields`
- `threshold_value`
- `actual_value`
- `action_label`



