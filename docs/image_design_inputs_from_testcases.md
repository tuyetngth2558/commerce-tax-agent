# Design Ảnh Đầu Vào Từ Bộ Testcase

Tài liệu này trích xuất trực tiếp từ các file trong `tests` để bạn design ảnh/PDF đầu vào cho frame upload.
Mục tiêu: chỉ cần nhìn tài liệu là dựng được ảnh mock đúng từng case.

## 1) Trường cần có trên ảnh để hệ thống đọc

- Tổng tiền: map vào `vlm.extracted_fields.total_amount`
- Ngày hóa đơn/chứng từ: map vào `vlm.extracted_fields.invoice_date`
- Mã số thuế: map vào `vlm.extracted_fields.tax_code`

Các trường hệ thống kỳ vọng thêm theo từng case:
- `vlm.total_amount`
- `vlm.needs_confirmation`
- `vlm.extraction_quality`
- `vlm.matched_csv_amount`
- `vlm.discrepancy_amount`

## 2) Quy tắc design ảnh theo chất lượng đọc

- `good`:
  - Chữ rõ, tương phản cao, không nghiêng.
  - Trường số tiền/ngày/MST đọc dễ.
  - Kỳ vọng `needs_confirmation = false` (đa số case).
- `fair` hoặc `review`:
  - Vẫn đọc được nhưng có 1 trường mơ hồ nhẹ (thường là tổng tiền).
  - Dùng để test luồng xác nhận (`needs_confirmation = true`).
- `poor`:
  - Mờ, lóa, thiếu sáng hoặc mất nét nặng.
  - Kết quả OCR có thể null/không chắc chắn.
  - Dùng để test block upload/process.

## 3) Checklist design ảnh theo từng testcase

### TC_HAPPY

- Ảnh file: `hoa_don_thang4_2026.jpg`
- Nội dung cần hiển thị trên ảnh:
  - Tổng tiền: `12.000.000`
  - Ngày: `05/04/2026`
  - MST: `0301234567`
- Kỳ vọng hệ thống:
  - `extraction_quality = good`
  - `needs_confirmation = false`
  - `matched_csv_amount = 12000000`
  - `discrepancy_amount = 0`

### TC_WARN_01 (near threshold)

- Ảnh file: `bien_lai_dichvu_0426.jpg`
- Nội dung cần hiển thị trên ảnh:
  - Tổng tiền: `5.500.000`
  - Ngày: `10/04/2026`
  - MST: `0312987654`
- Kỳ vọng hệ thống:
  - `extraction_quality = good`
  - `needs_confirmation = false`
  - `matched_csv_amount = 5500000`
  - `discrepancy_amount = 0`

### TC_WARN_02 (threshold exceeded)

- Ảnh file: `hoa_don_goods_0426.jpg`
- Nội dung cần hiển thị trên ảnh:
  - Tổng tiền: `25.000.000`
  - Ngày: `03/04/2026`
  - MST: `0312345678`
- Kỳ vọng hệ thống:
  - `extraction_quality = good`
  - `needs_confirmation = false`
  - `matched_csv_amount = 25000000`
  - `discrepancy_amount = 0`

### TC_WARN_03 (recon discrepancy)

- Ảnh file: `hoa_don_bich_0426.jpg`
- Nội dung cần hiển thị trên ảnh:
  - Tổng tiền OCR đọc ra: `18.800.000`
  - Ngày: `02/04/2026`
  - MST: `0312345678`
- Kỳ vọng hệ thống:
  - `extraction_quality = review`
  - `needs_confirmation = true`
  - `matched_csv_amount = 25000000`
  - `discrepancy_amount = 6200000`
- Lưu ý design:
  - Có thể làm vùng tổng tiền hơi khó đọc nhẹ để hợp lý với `review`.

### TC_WARN_04 (VLM block poor quality)

- Ảnh file: `hoa_don_mo_nhat_0426.jpg`
- Mục tiêu ảnh:
  - Ảnh mờ/lóa/thiếu sáng để mô phỏng OCR thất bại.
- Kỳ vọng hệ thống:
  - `extraction_quality = poor`
  - `needs_confirmation = true`
  - `total_amount = null`
  - `invoice_date = null`
  - `tax_code = null`
  - `matched_csv_amount = null`
  - `discrepancy_amount = null`
- Gợi ý design:
  - Làm blur mạnh phần số tiền + ngày + MST.
  - Có thể cắt mất một phần thông tin chính.

### TC_WARN_05 (VLM confirm fair)

- Ảnh file: `hoa_don_dich_vu_0426.jpg`
- Nội dung cần hiển thị trên ảnh:
  - Tổng tiền: `8.500.000`
  - Ngày: `15/04/2026`
  - MST: `0309876543`
- Kỳ vọng hệ thống:
  - `extraction_quality = fair`
  - `needs_confirmation = true`
  - `matched_csv_amount = 8500000`
  - `discrepancy_amount = 0`
  - confidence mong muốn:
    - total_amount: `0.72`
    - invoice_date: `0.90`
    - tax_code: `0.85`
- Lưu ý design:
  - Chỉ làm trường tổng tiền hơi khó đọc nhẹ, các trường còn lại rõ.

### TC_WARN_06 (unknown industry)

- Ảnh file: `hoa_don_thoi_trang_0426.jpg`
- Nội dung cần hiển thị trên ảnh:
  - Tổng tiền: `15.000.000`
  - Ngày: `08/04/2026`
  - MST: `0307654321`
- Kỳ vọng hệ thống:
  - `extraction_quality = good`
  - `needs_confirmation = false`
  - `matched_csv_amount = 15000000`
  - `discrepancy_amount = 0`
- Ghi chú:
  - Case này block do `industry` từ CSV, không phải do ảnh.

### TC_WARN_07 (industry mismatch)

- Ảnh file: `hoa_don_mismatch_0426.jpg`
- Nội dung cần hiển thị trên ảnh:
  - Tổng tiền: `9.000.000`
  - Ngày: `20/04/2026`
  - MST: `0301122334`
- Kỳ vọng hệ thống:
  - `extraction_quality = good`
  - `needs_confirmation = false`
  - `matched_csv_amount = 9000000`
  - `discrepancy_amount = 0`
- Ghi chú:
  - Case xác nhận do mismatch ngành giữa input và CSV, không phải do ảnh.

## 4) Prompt nhanh để design ảnh mock

Bạn có thể dùng prompt mẫu này khi tạo ảnh:

```text
Tạo ảnh hóa đơn tiếng Việt, bố cục rõ ràng.
Phải có 3 trường:
- Tổng tiền: <so_tien_raw_text>
- Ngày hóa đơn: <dd/mm/yyyy>
- Mã số thuế: <tax_code>
Chất lượng ảnh: <good|fair|review|poor>.
Nếu fair/review: làm trường Tổng tiền hơi khó đọc nhẹ.
Nếu poor: làm mờ/lóa mạnh khiến không đọc được tổng tiền, ngày, MST.
```

## 5) Mapping nhanh từ ảnh sang field upload

- Text "Tổng tiền" trên ảnh -> `extracted_fields.total_amount.raw_text`
- Giá trị số normalize -> `extracted_fields.total_amount.value`
- Text "Ngày" trên ảnh -> `extracted_fields.invoice_date.raw_text`
- Giá trị chuẩn hóa -> `extracted_fields.invoice_date.value` (`YYYY-MM-DD`)
- Text "MST" trên ảnh -> `extracted_fields.tax_code.raw_text`
- Giá trị normalize -> `extracted_fields.tax_code.value`

