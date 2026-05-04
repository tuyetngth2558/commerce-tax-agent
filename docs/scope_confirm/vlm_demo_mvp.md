# Demo MVP (vlm)

## 1. Mục tiêu Demo V1 (MVP)

### 1.1. Flow MVP cần demo

Luồng demo end-to-end cần chạy mượt mà theo trình tự sau:

1. Người dùng tải lên file CSV settlement và ảnh hóa đơn.
2. Hệ thống tự động thực hiện VLM document understanding và parse CSV.
3. Hệ thống tính thuế và phát hiện cảnh báo nếu có.
4. Dashboard hiển thị tổng quan doanh thu, thuế và banner cảnh báo.
5. Người dùng click vào alert hoặc số thuế để mở Explain Tax, xem giải thích chi tiết kèm căn cứ pháp luật.
6. Người dùng sửa số tiền VLM nhận sai, hệ thống tính lại ngay và cập nhật dashboard.

### 1.2. Kết quả demo cần thể hiện

Sau phần demo, người xem cần thấy rõ:

- Hệ thống nhận dữ liệu đầu vào từ nhiều nguồn: CSV và ảnh hóa đơn.
- Hệ thống có thể phát hiện mâu thuẫn dữ liệu và đưa ra cảnh báo phù hợp.
- Hệ thống có thể giải thích vì sao phát sinh cảnh báo hoặc phát sinh thuế.
- Hệ thống có thể cập nhật kết quả ngay sau khi người dùng chỉnh sửa dữ liệu.

## 2. Khóa phạm vi cho Demo V1 (Scope Lock)

### 2.1. Bắt buộc phải có trong bản demo

- Màn upload CSV và ảnh/PDF chứng từ, hỗ trợ nhiều file.
- Dashboard hiển thị ít nhất 3 chỉ số chính:
  - Doanh thu thuần
  - Tổng thuế phải nộp
  - Số cảnh báo
- Banner cảnh báo rõ ràng:
  - màu đỏ cho lệch dữ liệu
  - màu vàng cho ngưỡng thuế
- Popup hoặc modal Explain Tax khi người dùng click vào alert hoặc số thuế.
- Form sửa số tiền VLM extraction hoặc revenue và nút `Tính lại`.
- Luồng Correction hoàn chỉnh:
  - sửa dữ liệu
  - tính lại thuế
  - cập nhật dashboard ngay lập tức
- Ít nhất 2 test case demo có script rõ ràng:
  - 1 case bình thường
  - 1 case có cảnh báo

### 2.2. Không nhất thiết phải hoàn hảo trong demo

- Đăng nhập và phân quyền người dùng
- VLM production-grade
- RAG pháp lý đầy đủ
- Tích hợp API thật của sàn TMĐT
- Automation test đầy đủ

Ghi chú:

- Với demo V1, có thể chấp nhận dùng synthetic data hoặc mock VLM output nếu luồng nghiệp vụ thể hiện rõ.
- Manual demo kèm checklist rõ ràng vẫn được xem là đạt yêu cầu nếu chưa kịp automation.

## 3. API Contract Tối Thiểu

### 3.1. Danh sách API chính cho MVP

| Endpoint | Method | Mục đích | Sử dụng ở đâu |
|---|---|---|---|
| `/api/v1/upload` | POST | Upload CSV và ảnh hóa đơn | Màn upload |
| `/api/v1/process` | POST | VLM + parse + tính thuế + sinh alert | Sau khi upload |
| `/api/v1/explain-tax` | POST | Trả về giải thích luật chi tiết | Modal Explain Tax |
| `/api/v1/correction` | POST | Sửa dữ liệu và tính lại thuế | Form correction |

### 3.2. Quy ước chung

- Tất cả response đều trả về `session_id` hoặc `upload_id` để frontend tiếp tục flow.
- Tiền tệ trả về dạng `number`, đơn vị VND, không có dấu phẩy trong response.
- Ngày trả về định dạng `YYYY-MM-DD`.
- Alert cần có tối thiểu các trường:
  - `type`
  - `message`
  - `severity`
  - `action_label`
- Correction response phải trả về dữ liệu mới cho:
  - `dashboard`
  - `tax_result`
  - `alerts`
  - `validation`

### 3.3. Yêu cầu bổ sung cho response format

- Tất cả API cần có trường `status`.
- Nếu có lỗi, response cần có:
  - `error_code`
  - `error_message`
  - `details` nếu cần
- Nếu API thành công nhưng có cảnh báo, response vẫn cần trả về đầy đủ dữ liệu để frontend render tiếp.
- `risk_level` nên thống nhất một trong các giá trị:
  - `OK`
  - `CONFIRM`
  - `WARNING`
  - `BLOCK`

### 3.4. Upload API

Request:

- `multipart/form-data`
- Fields:
  - `seller_id`
  - `period`
  - `csv_file`
  - `invoice_images[]`

Response tối thiểu:

- `upload_id`
- `status`
- `csv_preview`
- `vlm_preview`
- `can_process`

### 3.5. Process API

Request JSON:

- `upload_id`
- `seller_id`
- `period`
- `industry`
- `num_months_in_period`
- `bank_deposits`
- `tax_already_withheld`

Response tối thiểu:

- `session_id`
- `status`
- `dashboard`
- `tax_result`
- `validation`
- `alerts`
- `vlm_result`
- `editable_fields`

### 3.6. Explain Tax API

Request JSON:

- `session_id`
- `alert_id`
- `question`
- `context`

Response tối thiểu:

- `query`
- `answer`
- `citations`
- `guardrail_passed`
- `disclaimer`

### 3.7. Correction API

Request JSON:

- `session_id`
- `document_id`
- `corrections[]`
- `trigger_recalculate`

Response tối thiểu:

- `session_id`
- `status`
- `updated_fields`
- `dashboard`
- `tax_result`
- `validation`
- `alerts`
- `activity_log`

## 4. Mock Files Đã Chuẩn Bị

Các file mock hiện có trong `docs/mocks/`:

- `upload_response.json`
- `process_request.json`
- `process_response_warning.json`
- `explain_tax_request.json`
- `explain_tax_response.json`
- `correction_request.json`
- `correction_response.json`
- `vlm_result_review_required.json` (file mới cho VLM extraction)

## 5. VLM Service Contract Gửi Cho Trang

MVP VLM output cần có:

- `document_id`
- `status`
- `provider`
- `processed_at`
- `processing_time_ms`
- `needs_confirmation`
- `extraction_quality`
- `extracted_fields.total_amount`
- `extracted_fields.invoice_date`
- `extracted_fields.tax_code` nếu có
- `warnings[]`

Quy ước field:

- `value`: giá trị đã normalize để backend dùng trực tiếp
- `raw_text`: text VLM trích xuất thực tế đọc được
- `needs_confirmation`: `true/false`
- `extraction_quality`: `good / review / poor`
- `bbox`: optional, chỉ cần nếu VLM service đã hỗ trợ

Rule để FE và BE xử lý:

- Nếu `needs_confirmation = true` tại `total_amount`, frontend cần gợi ý correction.
- Nếu `processing_time_ms < 2000`, coi như đạt mục tiêu demo.
- Chỉ cho phép process tiếp khi `status = success`.

## 6. Business Text Lock Gửi Cho Backend

### 6.1. Banner discrepancy

Title:

`Phát hiện lệch dữ liệu giữa CSV và VLM`

Body:

`Số tiền trên hóa đơn và dữ liệu CSV đang lệch quá ngưỡng 5.000.000 VND. Vui lòng kiểm tra trước khi chốt.`

CTA:

`Xem giải thích`

### 6.2. Banner threshold near

Title:

`Doanh thu đang gần ngưỡng 500.000.000 VND`

Body:

`Chỉ còn {remaining_amount} VND nữa là chạm ngưỡng. Bạn nên theo dõi sát để tránh khai sai.`

CTA:

`Xem chi tiết`

### 6.3. Banner threshold exceeded

Title:

`Doanh thu đã vượt ngưỡng 500.000.000 VND`

Body:

`Hệ thống đang áp dụng rule tính thuế cho mức doanh thu trên ngưỡng. Bấm vào để xem căn cứ và cách tính.`

CTA:

`Xem giải thích`

### 6.4. Low confidence suggestion

`VLM cần xác nhận trường tổng tiền. Vui lòng kiểm tra trước khi chốt số liệu.`

### 6.5. Correction success toast

`Đã cập nhật dữ liệu và tính lại kết quả thành công.`

## 7. Test Cases Đề Xuất Cho Demo

### Case 1 - Bình thường

- Upload CSV và ảnh hóa đơn hợp lệ
- VLM đọc được tổng tiền và không cần xác nhận
- Hệ thống tính thuế thành công
- Dashboard hiển thị số thuế và không có cảnh báo nghiêm trọng

### Case 2 - Có cảnh báo và correction

- Upload CSV và ảnh hóa đơn có dữ liệu lệch
- VLM đọc sai hoặc backend đánh dấu cần xác nhận
- Hệ thống sinh banner cảnh báo
- Người dùng mở Explain Tax
- Người dùng sửa số tiền
- Hệ thống tính lại và cập nhật dashboard




