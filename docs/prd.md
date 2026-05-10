# Product Requirement Document – Scaify MVP

---

## Scope

**Nền tảng mục tiêu:** Facebook, Zalo, Website, Instagram, TikTok (chỉ tiếp thị — không có chức năng thanh toán).  
**Đặc điểm:** Không có settlement tự động. CSV do người dùng tự ghi chép. Chứng cứ giao dịch là ảnh/PDF do người dùng upload.  
**Ngưỡng:** 1 tỷ VND/năm (Nghị định 1-41/2026).  
**Thuế:** net_revenue = revenue_raw. Không offset thuế đã khấu trừ.  

## Danh sách tính năng (Features)

### Core Features (Must-have – Bắt buộc)

| STT | Tính năng | Mô tả chi tiết (scope mới) | Tuần |
|-----|----------|---------------------------|------|
| 1 | **Xử lý CSV doanh thu** | Upload CSV do người dùng tự ghi chép. Schema: date, revenue, platform, customer, description, order_id, period, industry. Hỗ trợ alias: doanh_thu, amount, total | 1 |
| 2 | **OCR/VLM chứng cứ giao dịch** | Trích xuất từ ảnh/PDF: document_category (sales_invoice, return_document, deduction_document, transaction_screenshot, unknown), revenue, amount, issue_date, counterparty, order_id, seller_name, seller_tax_code. Cờ needs_review | 3 |
| 3 | **Tính thuế preview** | net_revenue = revenue_raw. Thuế GTGT/TNCN theo nhóm ngành (ND117/2025). Không offset. annualized_revenue từ period | 1 |
| 4 | **Hệ thống Alert & Cảnh báo** | Lệch dữ liệu CSV vs OCR (>=5% hoặc >=5M). Cảnh báo ngưỡng 1 tỷ: OK (<80%), CONFIRM (80-100%), WARNING (>100%). Cảnh báo đa kỳ | 2 |
| 5 | **Explain Tax** | Click vào thuế → giải thích: công thức, thuế suất, điều khoản, scope non-payment (không offset) | 2 |
| 6 | **Dashboard trực quan** | annualized_revenue, % ngưỡng 1 tỷ, GTGT/TNCN/tổng thuế, alerts, compliance score | 1 |
| 7 | **Chỉnh sửa & cập nhật** | User sửa revenue/OCR data → hệ thống tự tính lại và lưu log | 3 |

### Nice-to-have (Làm nếu kịp)

| STT | Tính năng | Mô tả chi tiết | Tuần ưu tiên |
|-----|----------|----------------|--------------|
| 8 | **Dự báo ngưỡng thuế** | Cảnh báo sớm khi annualized >= 80% ngưỡng 1 tỷ | 4 |
| 9 | **Xuất báo cáo hồ sơ** | Tạo file tổng hợp hồ sơ thuế cho kỳ | 4 |
| 10 | **Nhập tay doanh thu** | Cho phép nhập tổng doanh thu tháng thay vì upload CSV | 4 |
| 11 | **Biểu đồ xu hướng** | Line chart doanh thu & thuế theo thời gian | 5 |

## Yêu cầu phi chức năng (Non-functional)

- **Độ chính xác OCR/VLM:** ≥ 85% (với ảnh rõ), có cờ needs_review  
- **Thời gian phản hồi:** ≤ 5 giây cho pipeline đầy đủ (CSV + OCR + tax)  
- **Bảo mật:**  
  - Mã hóa dữ liệu tài chính  
  - Không lưu ảnh chứng từ lâu dài  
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
  OCR/VLM + Correction Flow  
  *(Core #2, #7)*  

- **Tuần 4:**  
  Hoàn thiện dashboard + Nice-to-have (nếu kịp)  

- **Tuần 5:**  
  Testing, polish, deploy, chuẩn bị demo  

## Ghi chú quan trọng

- Tax logic trong MVP được **simplified** để minh họa hệ thống  
- Không đại diện đầy đủ toàn bộ quy định pháp luật  
- OCR và AI được triển khai ở mức **demo-ready**, không production  

## Summary

MVP tập trung vào 3 giá trị chính:

1. **Đối soát doanh thu (reconciliation)**  
2. **Phát hiện rủi ro (alert)**  
3. **Giải thích rõ ràng (explainability)**  

> Scaify không chỉ tính thuế — mà giúp người dùng **tự ghi chép đúng và tránh sai thuế**

## Product Insight

Người dùng không cần một hệ thống phức tạp hơn.

Họ cần:
- biết mình có sai không  
- và nếu sai → sai ở đâu  

Scaify được thiết kế để giải quyết chính xác điều đó.
