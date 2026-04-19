# Data Dictionary — Output

## 1. CSV doanh thu

| Field         | Type             | Description                                   |
| ------------- | ---------------- | --------------------------------------------- |
| seller_id     | string           | Mã định danh người bán                        |
| period        | string (YYYY-MM) | Kỳ báo cáo theo tháng                         |
| industry      | string           | Loại hình kinh doanh (goods/services)         |
| platform_name | string           | Tên sàn TMĐT (Shopee, TikTok Shop, Lazada...) |
| revenue_raw   | number           | Doanh thu gộp trước khi trừ phí và hoàn trả   |
| platform_fees | number           | Tổng phí sàn thu                              |
| refunds       | number           | Tổng tiền hoàn trả                            |

---

## 2. PDF chứng từ

| Field                    | Type                | Description                                        |
| ------------------------ | ------------------- | -------------------------------------------------- |
| doc_type                 | string              | Loại tài liệu (tax_withholding_certificate)        |
| source_file              | string              | Đường dẫn file PDF gốc                             |
| ocr_debug_file           | string              | File debug OCR                                     |
| page_count               | number              | Số trang tài liệu                                  |
| document_type            | string              | Loại chứng từ chuẩn hóa                            |
| form_no                  | string              | Mẫu số chứng từ                                    |
| symbol                   | string              | Ký hiệu chứng từ                                   |
| document_no              | string / null       | Số chứng từ (có thể thiếu)                         |
| issue_date               | string (YYYY-MM-DD) | Ngày phát hành                                     |
| withholding_org_name     | string              | Tên tổ chức khấu trừ                               |
| withholding_org_tax_code | string              | Mã số thuế tổ chức                                 |
| withholding_org_address  | string              | Địa chỉ tổ chức                                    |
| withholding_org_phone    | string              | Số điện thoại tổ chức                              |
| seller_name              | string              | Tên người bán                                      |
| seller_tax_code          | string              | Mã số thuế người bán                               |
| nationality              | string              | Quốc tịch                                          |
| contact                  | string              | Thông tin liên hệ                                  |
| id_no                    | string / null       | Số giấy tờ tùy thân                                |
| issue_place              | string              | Nơi cấp                                            |
| tax_breakdown            | object              | Chi tiết thuế theo từng nhóm (goods, services,...) |
| revenue                  | number              | Doanh thu tính thuế                                |
| vat_tax                  | number              | Thuế GTGT                                          |
| pit_tax                  | number              | Thuế TNCN                                          |
| total_tax                | number              | Tổng thuế                                          |
| warnings                 | array[string]       | Cảnh báo khi OCR                                   |
| is_valid                 | boolean             | Trạng thái hợp lệ của dữ liệu                      |

---
