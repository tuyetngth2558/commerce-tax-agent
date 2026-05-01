# Explain Tax và Editable Fields

Tài liệu này mô tả:
- hệ thống sẽ giải thích những trường hợp nào trên dashboard
- người dùng được sửa dữ liệu ở những đâu
- phần nào là input, phần nào là output tính toán

## 1. Mục tiêu của phần giải thích

Phần Explain Tax trên dashboard chỉ giải thích các trường hợp có thể hành động được. Mục tiêu là giúp người dùng hiểu:
- vì sao hệ thống đang cảnh báo
- dữ liệu nào đang được dùng để tính
- người dùng cần sửa ở đâu để hệ thống tính lại

Không dùng phần giải thích để trình bày toàn bộ luật thuế dài dòng.

## 2. Các trường hợp cần giải thích

### 2.1 Doanh thu chạm hoặc vượt ngưỡng

Khi `annualized_revenue >= 500.000.000`, hệ thống cần giải thích:
- doanh thu nào đang được dùng để so ngưỡng
- vì sao ngưỡng này kích hoạt cảnh báo
- tác động của ngưỡng đến tax preview

### 2.2 CSV và VLM extraction bị lệch dữ liệu

Khi số tiền từ CSV khác với số tiền trích xuất từ ảnh/PDF bằng VLM quá ngưỡng, hệ thống cần giải thích:
- lệch bao nhiêu
- lệch ở trường nào
- dữ liệu nào đang được ưu tiên so sánh
- người dùng cần kiểm tra lại file nào

### 2.3 Field trích xuất chưa đủ tin cậy

Khi field quan trọng như `total_amount` cần xác nhận, hệ thống cần giải thích:
- VLM đã trích xuất được nhưng backend đánh giá chưa đủ chắc
- trường nào cần user xác nhận
- vì sao cần user sửa lại trước khi chốt kết quả

### 2.4 Có thuế đã khấu trừ tại nguồn

Khi `tax_withheld_gtgt > 0` hoặc `tax_withheld_tncn > 0`, hệ thống cần giải thích:
- phần nào đã được khấu trừ
- phần nào còn phải nộp
- vì sao số thuế còn phải nộp bị giảm

### 2.5 Sau khi user sửa dữ liệu

Khi user sửa dữ liệu rồi bấm `Tính lại`, hệ thống cần giải thích:
- field nào vừa thay đổi
- tax result đã thay đổi thế nào
- warning nào còn, warning nào mất

## 3. Người dùng được sửa dữ liệu ở đâu

### 3.1 Document review / correction drawer

Đây là nơi sửa quan trọng nhất.

Người dùng có thể sửa:
- `total_amount`
- `invoice_date`
- `tax_code`
- `document_type` nếu backend cần phân loại chứng từ

Dùng khi:
- VLM trích xuất sai số tiền
- VLM trích xuất sai ngày
- backend đánh giá field cần xác nhận

### 3.2 CSV settlement review

Nếu hệ thống cho phép chỉnh settlement data, người dùng có thể sửa:
- `revenue_raw`
- `platform_fees`
- `refunds`
- `industry`
- `period`

Dùng khi:
- CSV import sai
- map sai ngành
- số phí sàn hoặc hoàn trả cần chỉnh

### 3.3 Thuế đã khấu trừ

Người dùng có thể nhập hoặc sửa:
- `tax_withheld_gtgt`
- `tax_withheld_tncn`

Dùng khi:
- sàn hoặc chứng từ đã khấu trừ nhưng hệ thống chưa nhận đúng số
- user muốn nhập lại số từ chứng từ khấu trừ

## 4. Không nên cho sửa trực tiếp

Không nên cho user sửa trực tiếp các field output đã tính xong:
- `estimated_tax`
- `alerts_count`
- `total_revenue`
- `annualized_revenue`

Lý do:
- đây là output của hệ thống
- user phải sửa ở dữ liệu gốc rồi hệ thống mới tính lại

## 5. Quy ước hiển thị trên dashboard

### 5.1 Phần giải thích

Mỗi warning nên có:
- một câu kết luận ngắn
- lý do cảnh báo
- dữ liệu đã dùng để tính
- hành động đề xuất

### 5.2 Phần sửa dữ liệu

Khi user bấm sửa:
- mở `correction drawer` hoặc `edit modal`
- cho sửa field gốc
- bấm `Tính lại`
- dashboard cập nhật lại `tax_result`, `alerts`, `validation`

