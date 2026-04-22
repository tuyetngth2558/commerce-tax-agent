# Tax Logic Field Definitions v1

## 1. Mục tiêu

- Xác định rõ field đầu vào của CSV settlement.
- Xác định rõ field suy ra từ dữ liệu đầu vào.
- Xác định rõ field đầu ra để frontend render dashboard, cảnh báo và correction.
- Tách riêng phần **logic pháp lý** và **logic preview cho MVP**.

## 2. Input fields

### 2.1. Nhóm field từ CSV settlement

| Field | Type | Required | Ý nghĩa | Dùng trong |
|---|---|---:|---|---|
| `seller_id` | string | yes | Mã định danh shop/người bán | định danh, grouping |
| `period` | string | yes | Kỳ dữ liệu, ví dụ `2026-04` | annualize, hiển thị |
| `industry` | string | yes | Nhóm ngành nội bộ, ví dụ `goods`, `services`, `manufacturing`, `transport` | chọn tỷ lệ thuế |
| `platform_name` | string | no | Tên sàn, ví dụ Shopee, TikTok Shop | grouping, reconciliation |
| `revenue_raw` | number | yes | Doanh thu gộp từ sàn trước phí và hoàn trả | tính doanh thu thuần |
| `platform_fees` | number | yes | Phí sàn / phí nền tảng bị trừ | tính doanh thu thuần |
| `refunds` | number | yes | Giá trị hoàn trả / hoàn hàng làm giảm doanh thu | tính doanh thu thuần |

### 2.2. Nhóm field hỗ trợ đối chiếu / tax withheld

| Field | Type | Required | Ý nghĩa | Dùng trong |
|---|---|---:|---|---|
| `tax_withheld_gtgt` | number | no | Thuế GTGT đã bị khấu trừ tại nguồn | offset thuế |
| `tax_withheld_tncn` | number | no | Thuế TNCN đã bị khấu trừ tại nguồn | offset thuế |
| `bank_deposits` | number | no | Tổng tiền về tài khoản nếu có | validation, reconciliation |

## 3. Derived fields

| Field | Formula | Ý nghĩa | Dùng trong |
|---|---|---|---|
| `net_revenue` | `revenue_raw - platform_fees - refunds` | Doanh thu thuần | threshold, tax preview |
| `period_months` | parse từ `period` hoặc input riêng | Số tháng của kỳ dữ liệu | annualize |
| `annualized_revenue` | `net_revenue * 12 / period_months` | Doanh thu quy đổi theo năm | check ngưỡng 500 triệu |
| `is_above_threshold` | `annualized_revenue > 500000000` | Có vượt ngưỡng hay không | cảnh báo, phân luồng |
| `gtgt_rate` | map theo `industry` | Tỷ lệ GTGT theo nhóm ngành | tính thuế |
| `tncn_rate_preview` | map theo `industry` | Tỷ lệ TNCN dùng cho preview MVP | tính thuế preview |
| `gtgt_due` | `max(0, net_revenue * gtgt_rate - tax_withheld_gtgt)` | Thuế GTGT còn phải nộp | dashboard, summary |
| `tncn_due` | `max(0, net_revenue * tncn_rate_preview - tax_withheld_tncn)` | Thuế TNCN còn phải nộp | dashboard, summary |
| `total_tax_due` | `gtgt_due + tncn_due` | Tổng thuế còn phải nộp | dashboard |

## 4. Output fields

### 4.1. Dashboard / tax result

| Field | Type | Ý nghĩa |
|---|---|---|
| `dashboard.total_revenue` | number | Doanh thu hiển thị trên dashboard |
| `dashboard.estimated_tax` | number | Tổng thuế ước tính |
| `dashboard.alerts_count` | number | Số cảnh báo đang kích hoạt |
| `tax_result.net_revenue` | number | Doanh thu thuần |
| `tax_result.annualized_revenue` | number | Doanh thu quy đổi năm |
| `tax_result.gtgt_due` | number | Thuế GTGT còn phải nộp |
| `tax_result.tncn_due` | number | Thuế TNCN còn phải nộp |
| `tax_result.total_tax_due` | number | Tổng thuế còn phải nộp |
| `tax_result.tax_withheld_gtgt` | number | Thuế GTGT đã khấu trừ |
| `tax_result.tax_withheld_tncn` | number | Thuế TNCN đã khấu trừ |

### 4.2. Validation / alerts

| Field | Type | Ý nghĩa |
|---|---|---|
| `validation.risk_level` | string | `OK`, `CONFIRM`, `WARNING`, `BLOCK` |
| `validation.warnings[]` | array | Danh sách cảnh báo nghiệp vụ |
| `validation.confirmations[]` | array | Field cần user xác nhận |
| `alerts[]` | array | Danh sách alert để frontend hiển thị banner / modal |

## 5. Mapping nghiệp vụ chuẩn hoá

| Field | Diễn giải business |
|---|---|
| `revenue_raw` | Doanh thu gộp từ sàn |
| `platform_fees` | Phí sàn |
| `refunds` | Hoàn trả / hoàn hàng, là khoản giảm doanh thu |
| `net_revenue` | Doanh thu thuần |
| `annualized_revenue` | Doanh thu năm hóa để so ngưỡng |
| `tax_withheld_gtgt` | Thuế GTGT đã khấu trừ |
| `tax_withheld_tncn` | Thuế TNCN đã khấu trừ |

## 6. Rule logic dùng trong MVP

### 6.1. Ngưỡng doanh thu

- Nếu `annualized_revenue <= 500000000` thì đang ở trạng thái dưới ngưỡng.
- Nếu `annualized_revenue > 500000000` thì chuyển sang trạng thái có phát sinh thuế và cảnh báo.

### 6.2. Logic tax preview

- MVP được phép hiển thị `tax preview` trên dashboard.
- `tax preview` là kết quả tạm tính để người dùng theo dõi và sửa dữ liệu.
- `tax preview` không phải số liệu kê khai chính thức.

### 6.3. Logic refunds

- `refunds` là khoản hoàn trả làm giảm doanh thu.
- `refunds` không được hiểu là phí sàn.
- UI nên hiển thị là `Hoàn trả / hoàn hàng`.

## 7. Lưu ý triển khai

- `industry` phải được normalize về key nội bộ trước khi tính thuế.
- `period` nên convert về `period_months` để annualize.
- Nếu `platform_name` có nhiều sàn, backend nên aggregate theo sàn trước khi tổng hợp toàn shop.
- Nếu `tax_withheld_*` có dữ liệu, luôn offset vào `gtgt_due` và `tncn_due`.
- Nếu OCR confidence thấp, phải sinh `confirmation` cho field tiền quan trọng.


