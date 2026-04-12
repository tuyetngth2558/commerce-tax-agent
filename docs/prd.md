# Product Requirement Document – SCAI MVP (5 tuần)

---

## Danh sách tính năng (Features)

### Core Features (Must-have – Bắt buộc)

| STT | Tính năng | Mô tả chi tiết | Tuần |
|-----|----------|----------------|------|
| 1 | **Xử lý dữ liệu đa nguồn** | Upload CSV settlement + ảnh hóa đơn. Hỗ trợ format CSV mẫu từ sàn TMĐT | 1 |
| 2 | **OCR Hóa đơn thông minh** | Trích xuất số tiền, ngày, MST, nội dung từ ảnh/PDF (MVP dùng synthetic data) | 3 |
| 3 | **Tính thuế tự động** | Tính thuế GTGT/TNCN theo rule-based logic (simplified cho MVP) | 1 |
| 4 | **Hệ thống Alert & Cảnh báo** | Phát hiện lệch dữ liệu (CSV vs OCR), cảnh báo ngưỡng, dữ liệu bất thường | 2 |
| 5 | **Explain Tax** | Click vào thuế → hiển thị giải thích + căn cứ pháp lý | 2 |
| 6 | **Dashboard trực quan** | Hiển thị revenue, cost, tax, alerts, log hoạt động | 1 |
| 7 | **Chỉnh sửa & cập nhật dữ liệu** | User sửa revenue/invoice → hệ thống tự tính lại và lưu log | 3 |


### Nice-to-have (Làm nếu kịp)

| STT | Tính năng | Mô tả chi tiết | Tuần ưu tiên |
|-----|----------|----------------|--------------|
| 8 | **Dự báo ngưỡng thuế** | Cảnh báo sớm khi doanh thu sắp chạm ngưỡng quan trọng | 4 |
| 9 | **Xuất báo cáo thuế** | Tạo file báo cáo theo format mẫu | 4 |
| 10 | **Chatbot tư vấn pháp lý** | Hỏi đáp đơn giản về quy định thuế | 5 |
| 11 | **Biểu đồ xu hướng** | Line chart doanh thu & thuế theo thời gian (mock data) | 4 |


## Yêu cầu phi chức năng (Non-functional)

- **Độ chính xác OCR:** ≥ 92% (với ảnh rõ)  
- **Thời gian phản hồi:** ≤ 3 giây cho tính thuế & explain  
- **Bảo mật:**  
  - Mã hóa dữ liệu tài chính  
  - Không lưu ảnh hóa đơn lâu dài  
- **Khả năng mở rộng:**  
  - Có thể update rule thuế mà không sửa core logic  
- **Tính minh bạch:**  
  - Mọi kết quả đều có log + explain  


## Milestone theo tuần (5 tuần)

- **Tuần 1:**  
  CSV parsing + Tax Calculator + Dashboard  
  *(Core #1, #3, #6)*  

- **Tuần 2:**  
  Alert system + Explain Tax  
  *(Core #4, #5)*  

- **Tuần 3:**  
  OCR (simple / synthetic) + Correction Flow  
  *(Core #2, #7)*  

- **Tuần 4:**  
  Hoàn thiện dashboard + thêm Nice-to-have (nếu kịp)  

- **Tuần 5:**  
  Testing, polish, deploy, chuẩn bị demo  


## Ghi chú quan trọng

- Tax logic trong MVP được **simplified** để minh họa hệ thống  
- Không đại diện đầy đủ toàn bộ quy định pháp luật  
- OCR và AI được triển khai ở mức **demo-ready**, không production  


## Summary

MVP tập trung vào 3 giá trị chính:

1. **Tính thuế đúng (deterministic)**  
2. **Phát hiện rủi ro (alert)**  
3. **Giải thích rõ ràng (explainability)**  

> SCAI không chỉ tính thuế — mà giúp người dùng **tránh sai thuế**

## Product Insight

Người dùng không cần một hệ thống phức tạp hơn.

Họ cần:
- biết mình có sai không  
- và nếu sai → sai ở đâu  

SCAI được thiết kế để giải quyết chính xác điều đó.