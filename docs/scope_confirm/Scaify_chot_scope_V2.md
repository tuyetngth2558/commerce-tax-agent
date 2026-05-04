# Báo Cáo Chốt Hướng Phát Triển SCAI
Ngày: 25/04/2026

## 1. Flow tổng thể của SCAI

### 1.1. Luồng ngắn hạn hiện tại

Luồng MVP hiện tại của SCAI nên đi theo chuỗi sau:

1. Người dùng đăng nhập vào hệ thống.
2. Người dùng upload:
   - file CSV settlement từ sàn
   - file ảnh / PDF chứng từ để hệ thống đọc bằng VLM
3. Hệ thống tách dữ liệu đầu vào:
   - CSV để lấy doanh thu, phí sàn, hoàn trả
   - VLM để trích xuất số tiền, ngày chứng từ, mã số thuế, loại chứng từ
4. Hệ thống đối soát CSV với VLM:
   - so sánh số tiền
   - phát hiện lệch dữ liệu
   - đánh dấu dữ liệu cần xác nhận nếu VLM chưa đủ chắc chắn
5. Hệ thống tính thuế preview:
   - doanh thu thuần
   - doanh thu quy đổi năm
   - GTGT
   - TNCN preview
   - thuế đã khấu trừ tại nguồn nếu có
6. Dashboard hiển thị:
   - doanh thu
   - tổng thuế ước tính
   - số cảnh báo
   - trạng thái compliance
7. Người dùng click vào cảnh báo hoặc số thuế để xem phần giải thích.
8. Nếu cần, người dùng sửa dữ liệu.
9. Hệ thống tính lại ngay và cập nhật dashboard.

### 1.2. Luồng mở rộng

Định hướng của team với dự án, SCAI không dừng ở mức “tính thuế”.
SCAI tiến dần thành:

- nơi lưu lịch sử dữ liệu tài chính của shop
- nơi đối soát CSV, VLM, và các nguồn khác
- nơi theo dõi trạng thái tuân thủ theo tháng
- nơi tạo báo cáo cuối năm
- nơi xuất bộ hồ sơ sẵn cho kế toán hoặc kiểm tra

Tức là:

**MVP = xử lý dữ liệu và cảnh báo**

**Post-MVP = quản lý lịch sử, báo cáo, score, audit**

**Long-term = Compliance Copilot / Data Room cho HKD TMĐT**

## 2. Vấn đề hiện tại của team

### 2.1. Scope đang bị rộng

Hiện team đang có xu hướng làm nhiều thứ cùng lúc:
- UI
- VLM
- logic thuế
- giải thích luật
- database

Vấn đề là nhiều phần trong số này đang ở mức ý tưởng, chưa khóa được thứ tự ưu tiên.

### 2.2. Chưa có một “source of truth” rõ ràng

Hiện tại cần thống nhất rõ:
- field nào là input
- field nào là output
- field nào user được sửa
- field nào chỉ đọc
- field nào lưu DB
- field nào chỉ là mock/demo

Nếu không khóa phần này, backend, frontend và VLM sẽ lệch nhau.

### 2.3. Tax logic chưa đủ sạch để mở rộng sâu

Phần tính thuế hiện mới ở mức:
- tax preview
- rule-based
- đủ cho demo

Nhưng chưa nên đẩy sang hướng:
- chuẩn hóa pháp lý đầy đủ
- tối ưu mọi case
- thay thế hoàn toàn nghiệp vụ kế toán

Điều cần nhất lúc này là:
- đúng luồng
- đúng output
- đúng trải nghiệm người dùng

### 2.4. Phần giải thích chưa có độ bám dữ liệu mạnh

Explain Tax chỉ có giá trị khi nó trả lời được:
- vì sao cảnh báo
- dữ liệu nào gây ra cảnh báo
- user cần sửa chỗ nào
- sau khi sửa thì kết quả đổi ra sao

Nếu explain chỉ là đoạn luật chung chung thì không tạo ra giá trị sản phẩm.

### 2.5. Team đang thiếu cơ chế follow task

Hiện vấn đề không chỉ là code, mà còn là cách làm việc:
- task chưa rõ owner
- output chưa rõ
- update chưa đều
- dễ bị phụ thuộc lẫn nhau

Nếu không siết task, team sẽ tiếp tục thụ động và chậm nhịp.

## 3. Scope ưu tiên ở thời điểm hiện tại

### 3.1. Chốt scope phải làm ngay

Trong giai đoạn này, SCAI chỉ nên tập trung vào 6 khối sau:

1. **Login + user session**
   - có màn đăng nhập
   - giữ session đơn giản
   - đủ để demo flow end-to-end

2. **Upload CSV + VLM document**
   - nhập settlement CSV
   - nhập ảnh / PDF chứng từ
   - lưu metadata upload

3. **Đối soát dữ liệu**
   - so sánh CSV với VLM
   - phát hiện lệch
   - sinh warning rõ ràng

4. **Tax preview**
   - net revenue
   - annualized revenue
   - GTGT
   - TNCN preview
   - withheld tax offset

5. **Explain + correction**
   - giải thích tại sao cảnh báo
   - user sửa dữ liệu
   - tính lại ngay

6. **Persistence tối thiểu**
   - lưu user
   - lưu shop
   - lưu upload
   - lưu result
   - lưu report
   - lưu audit log

### 3.2. Không làm sâu trước 10/5

Các phần này chưa nên dồn lực quá nhiều:
- full RAG pháp lý
- fine-tune model riêng
- tích hợp sâu nhiều sàn cùng lúc
- workflow kế toán đa vai trò
- storage kiểu DMS đầy đủ

Lý do:
- tốn thời gian
- dễ lệch scope

## 4. Kế hoạch cụ thể

### Giai đoạn A: Khóa nền tảng

Mục tiêu:
- chốt flow
- chốt schema
- chốt API
- chốt dashboard fields

Việc cần làm:
- thống nhất input/output final
- thống nhất VLM output schema
- thống nhất các field editable
- thống nhất field lưu DB

Output mong muốn:
- 1 API contract final
- 1 schema JSON rõ ràng
- 1 bộ mock case chuẩn

### Giai đoạn B: Làm persistence

Mục tiêu:
- hệ thống có memory
- dữ liệu không bị mất sau một lượt demo

Việc cần làm:
- tạo bảng user/shop
- tạo bảng upload/document/result
- tạo bảng report
- tạo bảng audit log
- lưu version của kết quả xử lý

Output mong muốn:
- xem lại lịch sử theo shop
- xem lại report theo tháng
- xem lại warning theo phiên xử lý

### Giai đoạn C: Làm report + score

Mục tiêu:
- tăng retention
- làm sản phẩm có lý do quay lại hàng tháng

Việc cần làm:
- Monthly Health Report
- Compliance Score
- trend theo tháng
- tóm tắt tình trạng hồ sơ

Output mong muốn:
- người dùng thấy mình đang ổn hay không
- người dùng biết cần sửa gì để lên điểm

### Giai đoạn D: Làm explain + correction

Mục tiêu:
- sản phẩm minh bạch
- người dùng kiểm soát được dữ liệu

Việc cần làm:
- explain warning theo từng case
- cho sửa dữ liệu tại các điểm hợp lệ
- recalculate ngay sau khi sửa
- ghi audit thay đổi trước / sau

Output mong muốn:
- hiểu vì sao hệ thống cảnh báo
- biết đã sửa gì
- dashboard đổi ngay theo dữ liệu mới

### Giai đoạn E: Đóng gói cho buổi gọi vốn

Mục tiêu:
- demo trông như sản phẩm thật
- câu chuyện đầu tư rõ

Việc cần làm:
- chốt 3 test case
- chốt 1 flow demo chính
- chốt slide narrative
- chốt thông điệp monetization

Output mong muốn:
- demo mượt
- nói rõ pain
- nói rõ retention
- nói rõ cách kiếm tiền

## 5. Định hướng dài hạn của dự án

SCAI không nên được hiểu là một “máy tính thuế”.
SCAI nên được nhìn là:

**Compliance Copilot / Data Room cho shop TMĐT**

Nghĩa là:
- nơi dữ liệu được lưu lại
- nơi dữ liệu được đối soát
- nơi dữ liệu được giải thích
- nơi dữ liệu được chuẩn bị cho kế toán / quyết toán / kiểm tra

## 6. Chốt lại

Từ bây giờ đến buổi báo cáo, mục tiêu của SCAI là:

- trông như một sản phẩm có dữ liệu thật
- có lịch sử xử lý
- có report
- có score
- có explain
- có correction
- có kế hoạch kiếm tiền rõ



