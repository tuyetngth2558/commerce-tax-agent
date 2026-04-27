# Bộ test case mock

Bộ mock này dùng để test luồng `upload -> process -> explain -> correction`.

## Danh sách case

1. `tc_01_below_threshold_ok.json`
   - CSV hợp lệ
   - VLM dạng tốt, không cần xác nhận
   - Doanh thu năm chưa vượt ngưỡng
   - Không sinh cảnh báo

2. `tc_02_data_discrepancy.json`
   - CSV và VLM extraction lệch nhau
   - VLM cần xác nhận ở field tổng tiền
   - Doanh thu năm vượt ngưỡng
   - Sinh cảnh báo lệch dữ liệu và cảnh báo ngưỡng

3. `tc_03_correction_recalculate.json`
   - Bắt đầu từ case lệch dữ liệu
   - Người dùng sửa giá trị VLM extraction
   - Hệ thống tính lại và cập nhật cảnh báo

## Quy ước

- `input`: dữ liệu đầu vào để backend/FE mock.
- `expected`: kết quả mong đợi sau khi process/correction.
- Các số tiền đều dùng đơn vị `VND`.
- Mục tiêu chính là test `dashboard`, `tax_result`, `alerts`, và `validation`.
