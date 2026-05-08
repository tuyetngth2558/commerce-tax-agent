# Scaify - Định hướng hiển thị UI người dùng

Định vị mới:

- đối soát dữ liệu
- kiểm soát thuế trước khi kê khai
- chuẩn bị hồ sơ
- không thay thế kế toán

## 1. Trang chủ

Mục tiêu:
- Là màn trung tâm để user biết đang có vấn đề gì và cần làm gì tiếp.

Nên hiển thị:
- Banner demo nếu đang ở demo mode.
- KPI tổng quan.
- 1 shop: trend + đối soát chứng từ + cảnh báo.
- Đa shop: so sánh shop + mức sẵn sàng kê khai + shop rủi ro nhất.
- Khối action rõ:
  - Đối soát ngay
  - Xem hồ sơ tháng
  - Xem lý do
  - Mở shop lệch
- Right sidebar tiện ích / cập nhật / nhật ký hoạt động.

Không nên hiển thị:
- Card chỉ có số nhưng không dẫn tới hành động.
- Copy mơ hồ như dashboard tài chính tổng quát.

## 2. Quản lý Shops

Mục tiêu:
- Danh mục các shop đang theo dõi.

Nên hiển thị:
- Danh sách shop.
- Trạng thái shop.
- Kỳ gần nhất.
- Số cảnh báo.
- Chọn shop / mở shop.
- Search thật.

Không nên hiển thị:
- Nút filter/export/pagination nếu chưa có logic thật.
- Status badge luôn giống nhau cho mọi shop.

## 3. Tải dữ liệu

Mục tiêu:
- Là nơi upload dữ liệu và xử lý theo phiên.

Nên hiển thị:
- Chọn shop.
- Upload CSV settlement.
- Upload chứng từ khấu trừ (ảnh / PDF).
- Kết quả OCR / parse.
- Kết quả đối soát.
- Cảnh báo và giải thích.
- Nút correction / recalculate.

Không nên hiển thị:
- Các nút placeholder.
- Diễn giải chứng từ như chi phí nếu bản chất là chứng từ khấu trừ.

## 4. Lịch sử phiên

Mục tiêu:
- Lịch sử các phiên xử lý.

Nên hiển thị:
- Mã phiên.
- Shop.
- File đã upload.
- Trạng thái xử lý.
- Kết quả tóm tắt.
- Link xem chi tiết phiên.

Không nên hiển thị:
- Audit trail thay đổi dữ liệu.
- Thông tin quá giống Audit.

## 5. Điểm tuân thủ

Mục tiêu:
- Cho user biết dữ liệu đang sẵn sàng để kê khai / kiểm soát đến đâu.

Nên hiển thị:
- Score tổng hợp nội bộ.
- Label trạng thái: an toàn / cần theo dõi / cần xử lý.
- Nhóm rủi ro:
  - thiếu dữ liệu
  - lệch dữ liệu
  - gần ngưỡng
  - cần xác nhận
- CTA đi tới nơi xử lý.

Không nên hiển thị:
- Điểm như một kết luận pháp lý.
- Nội dung không có hành động tiếp theo.

## 6. Báo cáo tháng

Mục tiêu:
- Tóm tắt dữ liệu theo tháng để rà soát trước kê khai.

Nên hiển thị:
- KPI tháng.
- Trend doanh thu.
- Trend cảnh báo.
- Chứng từ đã xác nhận.
- Chênh lệch đã xử lý.
- Gợi ý AI ngắn và hành động được.

Không nên hiển thị:
- Dạng dashboard trùng hoàn toàn với Home.

## 7. Nhật ký kiểm toán

Mục tiêu:
- Nhật ký kiểm toán / thay đổi dữ liệu.

Nên hiển thị:
- Ai làm gì.
- Khi nào.
- Với đối tượng nào.
- Trước / sau nếu có.
- Filter theo loại action.

Không nên hiển thị:
- Nội dung lịch sử phiên xử lý nếu không có khác biệt rõ với History.

## 8. Tổng quan thuế cuối năm

Mục tiêu:
- Chuẩn bị hồ sơ cuối năm.

Nên hiển thị:
- Checklist năm.
- Mức sẵn sàng hồ sơ.
- Tài liệu gần nhất.
- Mục còn thiếu.
- CTA hoàn thiện hồ sơ / xuất bộ hồ sơ năm.

Không nên hiển thị:
- Quá nhiều biểu đồ.
- Nội dung lan sang báo cáo tháng.

## Lưu ý

- Mỗi trang chỉ trả lời 1 câu hỏi chính.
- Mỗi card/ chart dẫn tới 1 hành động thật.
- Dữ liệu và kết luận phải tách rõ.
- Cảnh báo phải đi kèm lý do và bước tiếp theo.






