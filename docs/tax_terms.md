# Tax Terms 

## 1. Thuật ngữ chính

| Thuật ngữ | Diễn giải thống nhất | 
|---|---|
| `revenue_raw` | Doanh thu gộp phát sinh trên sàn, trước khi trừ phí sàn và hoàn trả |
| `platform_fees` | Phí sàn / phí nền tảng bị trừ bởi marketplace |
| `refunds` | Giá trị hoàn trả cho đơn bị hoàn / huỷ / trả hàng. Đây không phải doanh thu. Nếu team muốn dùng cụm “phí hoàn hàng” thì phải hiểu là khoản giảm doanh thu do hoàn trả | 
| `net_revenue` | Doanh thu thuần sau khi trừ phí sàn và hoàn trả |
| `annualized_revenue` | Doanh thu quy đổi theo năm để so ngưỡng thuế | 
| `industry` | Nhóm ngành áp tỷ lệ thuế. Ví dụ: `goods`, `services`, `manufacturing`, `transport` | 
| `seller_id` | Mã định danh người bán / shop |
| `period` | Kỳ dữ liệu, ví dụ `2026-04` | 
| `platform_name` | Tên sàn hoặc nền tảng, ví dụ Shopee, TikTok Shop | 
| `tax_withheld_gtgt` | Thuế GTGT đã bị khấu trừ tại nguồn | 
| `tax_withheld_tncn` | Thuế TNCN đã bị khấu trừ tại nguồn | 

## 2. Công thức chuẩn

```text
net_revenue = revenue_raw - platform_fees - refunds
annualized_revenue = net_revenue × 12 / số_tháng_dữ_liệu
tax_due = tax_calculated - tax_withheld
```

## 3. Quy ước dùng trong dự án

- `refunds` nên được hiểu là khoản hoàn trả làm giảm doanh thu, không phải chi phí vận hành.
- Nếu cần diễn đạt bằng ngôn ngữ business cho người dùng, có thể dùng:
  - “hoàn trả”
  - “giá trị đơn hoàn”
  - “khoản giảm doanh thu do hoàn hàng”
- Không nên dùng lẫn `refunds` với `platform_fees`.
- Các field như `seller_id`, `period`, `platform_name` rất quan trọng cho pipeline, nhưng không đi trực tiếp vào công thức tính thuế.

## 4. Ghi chú

- UI nên hiển thị `refunds` là “Hoàn trả / hoàn hàng”.
- Backend nên giữ nguyên key `refunds` để tránh lệch schema.


