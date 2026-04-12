# Báo cáo Nghiên cứu – SCAI: Hệ thống Multi‑agent Tự chủ Vận hành & Quyết toán Thuế Real‑time cho Nhà bán hàng TMĐT Đa kênh

## Bối cảnh và sự cần thiết

Sự bùng nổ của Thương mại Điện tử tại Việt Nam đã kéo theo những thay đổi lớn trong chính sách thuế dành cho hộ kinh doanh cá thể. Từ năm 2026, nhiều quy định mới về thuế kê khai, hóa đơn điện tử và chứng từ thanh toán không dùng tiền mặt sẽ được áp dụng nghiêm ngặt hơn.

**Các mốc pháp lý quan trọng gần đây:**
- **Thông tư 40/2021/TT-BTC** (và các sửa đổi bổ sung): Quy định về thuế giá trị gia tăng (GTGT) và thuế thu nhập cá nhân (TNCN) đối với hộ kinh doanh.
- **Nghị định 123/2020/NĐ-CP**: Quy định về hóa đơn, chứng từ (hóa đơn điện tử bắt buộc với nhiều trường hợp).
- **Yêu cầu chứng từ thanh toán không dùng tiền mặt** đối với các giao dịch có giá trị lớn (theo quy định hiện hành của Ngân hàng Nhà nước và Bộ Tài chính, ví dụ Nghị định 181/2025/NĐ-CP có hiệu lực từ 01/07/2025).

Hộ kinh doanh TMĐT đang gặp khó khăn lớn khi dữ liệu doanh thu nằm rải rác trên nhiều sàn (CSV settlement, hóa đơn scan, email…), trong khi chủ hộ thường không am hiểu kế toán, dẫn đến sai sót kê khai, bỏ sót chi phí khấu trừ và dễ bị cơ quan thuế xử phạt.

## Vấn đề cốt lõi (Pain Points)

1. **Thiếu tự động hóa**  
   Phải thu thập và nhập liệu thủ công từ nhiều nguồn (CSV của sàn, ảnh hóa đơn, email, thông báo ngân hàng). Dữ liệu bị phân mảnh, mất nhiều thời gian đối soát.

2. **Sai sót trong tính thuế**  
   Khó áp dụng đúng tỷ lệ thuế GTGT và TNCN theo ngành nghề và ngưỡng doanh thu. Mỗi sàn có cách xuất báo cáo khác nhau, dễ nhầm lẫn khi gộp.

3. **Rủi ro chứng từ**  
   Nhiều khoản chi không được khấu trừ do thiếu chứng từ thanh toán không dùng tiền mặt (đặc biệt với các giao dịch từ 5 triệu đồng trở lên). Nhà bán hàng không được cảnh báo kịp thời.

4. **Không chủ động quản lý ngưỡng thuế**  
   Dễ bị bất ngờ khi doanh thu chạm các mốc thay đổi cách tính thuế (ví dụ ngưỡng 500 triệu/năm thay đổi thuế suất) hoặc yêu cầu kê khai (ngưỡng 200 triệu từ 2026).

## Giải pháp AI Agent – SCAI

Xây dựng hệ thống **SCAI (Social Commerce AI Agent)** với các khả năng chính:

- **Thu thập và chuẩn hóa dữ liệu đơn hàng** từ file CSV settlement của các sàn TMĐT (Shopee, TikTok Shop, Lazada…).
- **Sử dụng OCR + post‑processing** để trích xuất thông tin từ ảnh/PDF hóa đơn (tổng tiền, mã số thuế, ngày tháng).
- **Tính toán thuế theo quy định hiện hành** bằng Rule‑based Engine kết hợp RAG tra cứu văn bản pháp luật (Thông tư 40, Nghị định 123…).
- **Tự động phát hiện chênh lệch** giữa dữ liệu sàn và chứng từ, đưa ra cảnh báo kịp thời (bao gồm cảnh báo ngưỡng thuế và cảnh báo lệch >5tr theo quy định thanh toán không dùng tiền mặt).
- **Cung cấp dashboard trực quan** kèm giải thích rõ ràng (căn cứ điều khoản pháp luật) khi có cảnh báo.
- **Cho phép người dùng chỉnh sửa dữ liệu** và tính lại thuế ngay lập tức (correction flow).

## Lợi ích đo lường

- **Giảm đáng kể thời gian đối soát và kê khai thuế** (mục tiêu giảm 70‑80%).
- **Giảm rủi ro bị truy thu hoặc phạt** do sai sót kê khai hoặc thiếu chứng từ hợp lệ.
- **Giúp chủ hộ chủ động quản lý dòng tiền và ngưỡng thuế** (cảnh báo vàng khi sắp chạm mốc 500tr hoặc 200tr).
- **Tăng tính minh bạch và chuyên nghiệp** trong quản lý tài chính của hộ kinh doanh TMĐT.

---

# User Persona & Target Segments

## Bảng tổng hợp nhóm người dùng mục tiêu

| Nhóm người dùng | Đặc điểm vận hành | Vấn đề cụ thể (Pain Points) |
|----------------|------------------|-----------------------------|
| **Chủ shop TMĐT đa kênh (Nhóm chính)** | Kinh doanh trên Shopee, TikTok Shop, Lazada… | Dữ liệu doanh thu phân mảnh giữa các sàn, khó đối soát và kê khai thuế chính xác |
| **Tiểu thương kết hợp bán lẻ & online** | Có cửa hàng vật lý kết hợp bán hàng trực tuyến | Quản lý đồng thời hóa đơn giấy và hóa đơn điện tử, dễ bỏ sót chi phí khấu trừ |
| **Hộ kinh doanh dịch vụ** | Quán ăn, cà phê, spa, dịch vụ làm đẹp… | Áp lực xuất hóa đơn điện tử và tuân thủ quy định thanh toán không dùng tiền mặt |

## Persona điển hình

### Hộ kinh doanh điển hình

- **Độ tuổi:** 28–40  
- **Kênh bán hàng chính:** Shopee, TikTok Shop  
- **Doanh thu trung bình:** 350 – 650 triệu đồng/năm  
- **Trình độ công nghệ:** Trung bình (sử dụng Excel cơ bản, chưa quen phần mềm kế toán chuyên sâu)

## Nỗi đau chính (Pain Points)

- Mỗi tháng mất **2–4 giờ** tổng hợp doanh thu từ nhiều sàn và đối chiếu hóa đơn  
- Khó khăn trong việc kê khai **thuế GTGT và TNCN**  
- Dễ sai sót → bị **nhắc nhở hoặc truy thu**  
- Không biết khi nào doanh thu **chạm ngưỡng quan trọng**  
- Lo ngại chi phí không được khấu trừ do:
  - thiếu chứng từ thanh toán không dùng tiền mặt  

## Hành vi hiện tại

- Xuất CSV từ các sàn TMĐT và xử lý bằng Excel  
- Lưu ảnh hóa đơn trên điện thoại hoặc Google Drive  
- Nhờ người thân hoặc thuê kế toán hỗ trợ  

## Mục tiêu khi sử dụng SCAI

- Upload CSV + hóa đơn → **ra kết quả ngay lập tức**  
- Hiểu rõ **cách tính thuế + căn cứ pháp lý**  
- Nhận cảnh báo:
  - gần ngưỡng thuế  
  - hóa đơn không hợp lệ  
- Có dashboard trực quan, dễ theo dõi  

## Câu nói điển hình

> “Tôi cần một công cụ có thể tự động tính thuế và giải thích rõ ràng như một người kế toán, để tôi không phải mất quá nhiều thời gian và lo lắng về việc kê khai sai quy định.”

---

# Competitor Analysis

## Bảng so sánh chi tiết

| Tiêu chí | KiotViet / Sapo | MISA AMIS HKD | **SCAI (Social Commerce AI Agent)** |
|----------|----------------|---------------|-------------------------------------|
| **Mục tiêu cốt lõi** | Quản lý bán hàng, kho hàng và hóa đơn | Tuân thủ kế toán và báo cáo tài chính | Tự động đối soát, tính thuế & tuân thủ TMĐT |
| **Công nghệ trích xuất** | Nhập liệu thủ công hoặc quét mã vạch | Tích hợp hóa đơn điện tử | OCR + LLM xử lý hóa đơn phi cấu trúc |
| **Khả năng giải thích** | Không có hoặc hướng dẫn tĩnh | Nhắc nhở theo quy định | Explain Tax theo ngữ cảnh + trích dẫn luật |
| **Cơ chế cảnh báo** | Tồn kho, công nợ | Hạn nộp tờ khai | Real-time: lệch dữ liệu, ngưỡng thuế, hóa đơn không hợp lệ |
| **Khả năng tương tác** | Hạn chế | Có nhưng phức tạp | Correction flow: sửa → tự động tính lại |

## Lợi thế cạnh tranh của SCAI

SCAI không cạnh tranh trực tiếp với các phần mềm kế toán toàn diện.  
Thay vào đó, SCAI tập trung vào:

> **Thuế TMĐT cho hộ kinh doanh nhỏ và vừa** — phân khúc đang gặp nhiều khó khăn nhất khi chuyển sang kê khai.

### Điểm mạnh nổi bật

#### 1. Chuyên sâu cho TMĐT
- Xử lý dữ liệu từ nhiều sàn:
  - Shopee  
  - TikTok Shop  
  - Lazada  
- Giải quyết bài toán **data fragmentation**

#### 2. OCR + AI xử lý chứng từ
- Đọc hóa đơn từ ảnh  
- Trích xuất dữ liệu tự động  
- Giảm nhập liệu thủ công  

#### 3. Explain Tax (cực kỳ quan trọng)
- Giải thích:
  - vì sao phải đóng thuế  
  - áp dụng điều luật nào  
- Trích dẫn rõ ràng  

=> Tăng **trust** (điểm khác biệt lớn nhất)

#### 4. Cảnh báo chủ động (real-time)
- Lệch dữ liệu (CSV vs hóa đơn)  
- Gần ngưỡng thuế  
- Hóa đơn không hợp lệ  

=> Giúp **tránh sai trước khi bị phạt**

#### 5. Tương tác linh hoạt
- Cho phép sửa dữ liệu  
- Tự động tính lại  

=> Trải nghiệm giống:
> “kế toán cá nhân”

## Positioning

> **SCAI = Compliance-as-a-Service cho TMĐT**

- Không thay thế phần mềm kế toán  
- Mà **bổ trợ**:

| Vai trò | Công cụ |
|--------|--------|
| Ghi nhận kế toán | MISA / Sapo |
| Tránh sai thuế | SCAI |

## Key Insight

Người dùng không thiếu công cụ kế toán.  
Họ thiếu:

> **Một hệ thống giúp họ không mắc sai lầm về thuế.**

## Kết luận

SCAI định vị là:

> **AI Copilot giúp hộ kinh doanh TMĐT tránh sai thuế,  
không chỉ tính toán mà còn giải thích và cảnh báo.**

---

# Product Requirement Document – SCAI MVP (5 tuần)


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