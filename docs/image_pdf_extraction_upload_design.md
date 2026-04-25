# Image/PDF Extraction Spec for Web Upload

Tài liệu này chuẩn hóa cách trích xuất dữ liệu từ file ảnh hoặc PDF chứng từ sang Markdown, để team UI/BE dùng thống nhất khi thiết kế màn upload và pipeline xử lý.

## 1) Mục tiêu

- Nhận file ảnh (`.jpg`, `.jpeg`, `.png`, `.webp`) hoặc PDF (`.pdf`) từ người dùng.
- Trích xuất các trường quan trọng phục vụ tính thuế và đối soát.
- Trả về 1 file Markdown có cấu trúc cố định để:
  - QA dễ review
  - UI dễ map ra form edit/confirm
  - Backend dễ chuyển thành JSON chuẩn

## 2) Trường dữ liệu cần trích xuất

### 2.1 Trường lõi (bắt buộc ưu tiên)

- `document_id`: mã tài liệu nội bộ
- `document_type`: loại chứng từ chuẩn hóa
- `source_file`: tên file gốc
- `page_count`: số trang (đặc biệt cho PDF)
- `total_amount`: tổng tiền trên chứng từ
- `invoice_date`: ngày chứng từ (`YYYY-MM-DD`)
- `tax_code`: mã số thuế (nếu có)
- `needs_confirmation`: có cần người dùng xác nhận không
- `extraction_quality`: `good` | `review` | `fair` | `poor`
- `warnings[]`: cảnh báo OCR/VLM

### 2.2 Trường mở rộng (nên có nếu đọc được)

- `form_no`, `symbol`, `document_no`, `issue_date`
- `withholding_org_name`, `withholding_org_tax_code`
- `withholding_org_address`, `withholding_org_phone`
- `seller_name`, `seller_tax_code`
- `nationality`, `contact`, `id_no`, `issue_place`
- `tax_breakdown` (goods/services/manufacturing/transport)
- `vat_tax`, `pit_tax`, `total_tax`

## 3) Markdown output chuẩn (để lưu kết quả trích xuất)

Dùng template sau cho **mỗi file ảnh/PDF**:

```markdown
# Extraction Result

## File Info
- source_file: <file_name>
- document_id: <document_id>
- file_type: <image|pdf>
- page_count: <number>
- extraction_time: <ISO8601>

## Document Classification
- document_type: <invoice|tax_withholding_certificate|other>
- extraction_quality: <good|review|fair|poor>
- needs_confirmation: <true|false>

## Core Fields
- total_amount: <number|null>
- invoice_date: <YYYY-MM-DD|null>
- tax_code: <string|null>

## Extended Fields
- form_no: <string|null>
- symbol: <string|null>
- document_no: <string|null>
- issue_date: <YYYY-MM-DD|null>
- withholding_org_name: <string|null>
- withholding_org_tax_code: <string|null>
- seller_name: <string|null>
- seller_tax_code: <string|null>
- vat_tax: <number|null>
- pit_tax: <number|null>
- total_tax: <number|null>

## Extracted Fields (raw + normalized + confidence)
- total_amount:
  - raw_text: "<text_from_doc>"
  - value: <number|null>
  - confidence: <0..1>
- invoice_date:
  - raw_text: "<text_from_doc>"
  - value: "<YYYY-MM-DD|null>"
  - confidence: <0..1>
- tax_code:
  - raw_text: "<text_from_doc>"
  - value: "<string|null>"
  - confidence: <0..1>

## Validation
- is_valid: <true|false>
- validation_errors:
  - <error_1>
  - <error_2>

## Warnings
- <warning_1>
- <warning_2>

## Suggested Editable Fields (for UI form)
- editable_fields:
  - total_amount
  - invoice_date
  - tax_code
```

## 4) Hướng dẫn design field trên web upload

### 4.1 Field nhóm "Thông tin file"

- `source_file`: text read-only
- `file_type`: badge read-only
- `page_count`: number read-only
- `document_id`: hidden hoặc read-only

### 4.2 Field nhóm "Thông tin chứng từ" (có thể chỉnh)

- `document_type`: select
  - options: `invoice`, `tax_withholding_certificate`, `other`
- `invoice_date`: date picker (format `YYYY-MM-DD`)
- `tax_code`: text input, validate regex MST Việt Nam (`10` hoặc `13` số)
- `total_amount`: currency input (VND), không cho âm

### 4.3 Field nhóm "Chất lượng trích xuất"

- `extraction_quality`: badge màu
  - `good` = xanh
  - `review`/`fair` = vàng
  - `poor` = đỏ
- `needs_confirmation = true`: mở panel "Xác nhận dữ liệu"
- Nếu `extraction_quality = poor`: khóa nút submit chính, chỉ cho "Upload lại" hoặc "Nhập tay"

### 4.4 Field nhóm "Cảnh báo/khuyến nghị"

- Hiển thị `warnings[]` dạng list
- Nếu có warning nghiêm trọng: banner đỏ + CTA rõ ràng
- CTA đề xuất:
  - `Chụp lại ảnh`
  - `Sửa dữ liệu`
  - `Xác nhận`

## 5) Validation rules đề xuất cho frontend

- `total_amount` phải là số >= 0
- `invoice_date` không được lớn hơn ngày hiện tại
- `tax_code`:
  - cho phép null nếu chứng từ không có MST
  - nếu có giá trị: bắt buộc đúng pattern MST
- `document_type` bắt buộc
- Nếu `needs_confirmation = true`, bắt buộc user bấm xác nhận trước submit
- Nếu `extraction_quality = poor`, `can_submit = false`

## 6) Mapping sang payload upload/process

Khi user bấm submit, payload nên map tối thiểu:

```json
{
  "document_id": "doc_inv_001",
  "source_file": "hoa_don_001.jpg",
  "document_type": "invoice",
  "total_amount": 18800000,
  "invoice_date": "2026-04-02",
  "tax_code": "0301234567",
  "needs_confirmation": true,
  "extraction_quality": "review",
  "warnings": [
    "Truong tong tien co do tin cay thap"
  ]
}
```

## 7) Luồng UI khuyến nghị

1. User upload file ảnh/PDF.
2. Gọi API extraction.
3. Render kết quả theo các nhóm field ở trên.
4. Nếu cần xác nhận (`needs_confirmation=true`), mở form chỉnh sửa.
5. Validate dữ liệu.
6. Submit payload đã chuẩn hóa.

## 8) Checklist bàn giao cho team design/dev

- Có màn preview file (ảnh hoặc PDF).
- Có phần hiển thị confidence theo field.
- Có trạng thái `good/review/fair/poor` rõ màu.
- Có cơ chế chỉnh sửa các field trọng yếu (`total_amount`, `invoice_date`, `tax_code`).
- Có trạng thái block khi chất lượng quá thấp.
- Có message lỗi/khuyến nghị rõ ràng, không kỹ thuật quá mức.

