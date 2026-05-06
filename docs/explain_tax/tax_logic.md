# Logic tính thuế hộ kinh doanh TMĐT v1

## 1. Lưu ý rất quan trọng

- Tài liệu này bám theo khung pháp lý hiện hành tại thời điểm tháng 4/2026.
- Mốc doanh thu đang áp dụng cho hộ kinh doanh, cá nhân kinh doanh là `500.000.000 đồng/năm`.
- Agent hỗ trợ ước tính và chuẩn bị dữ liệu khai thuế, chưa thay thế kê khai chính thức.

## 2. Căn cứ pháp lý chính đang dùng trong tài liệu

- Luật Thuế giá trị gia tăng số `149/2025/QH15`.
- Luật Thuế thu nhập cá nhân số `109/2025/QH15`.
- Nghị định `68/2026/NĐ-CP` quy định chính sách thuế và quản lý thuế đối với hộ kinh doanh, cá nhân kinh doanh.
- Thông tư `18/2026/TT-BTC` hướng dẫn hồ sơ, thủ tục quản lý thuế liên quan.

## 3. Bài toán business mà hệ thống cần trả lời

Hệ thống cần hỗ trợ chủ shop trả lời 4 câu hỏi:

1. Doanh thu hiện tại của shop đã vượt ngưỡng phải nộp thuế hay chưa?
2. Nếu đã vượt ngưỡng thì đang rơi vào cách tính thuế nào?
3. Số thuế hiển thị trên dashboard là số tạm tính theo luật hay chỉ là số preview để theo dõi?
4. Nếu OCR đọc sai hóa đơn hoặc người dùng sửa số tiền, hệ thống có tự cập nhật lại cảnh báo và số thuế hay không?

## 4. Giải thích các thuật ngữ chuyên ngành

### Doanh thu năm (Gross Revenue)

Là tổng doanh thu của hoạt động kinh doanh trong năm dương lịch, dùng để xác định shop có vượt ngưỡng phải nộp thuế hay không.

### Doanh thu tính thuế

Là phần doanh thu được dùng làm cơ sở để tính thuế theo từng phương pháp. Tùy phương pháp mà doanh thu tính thuế có thể là:

- toàn bộ doanh thu chịu thuế; hoặc
- phần doanh thu vượt trên mức `500 triệu đồng`.

### Thu nhập tính thuế

Là phần thu nhập còn lại sau khi lấy doanh thu trừ đi chi phí liên quan đến hoạt động sản xuất, kinh doanh theo quy định.

Công thức khái quát:

`Thu nhập tính thuế = Doanh thu - Chi phí được trừ`

### Chi phí được trừ

Là các khoản chi phục vụ hoạt động kinh doanh và đáp ứng điều kiện pháp luật để được tính vào chi phí khi xác định thu nhập tính thuế.

### Phương pháp tính thuế theo tỷ lệ trên doanh thu

Là cách tính dùng tỷ lệ phần trăm nhân với doanh thu tính thuế.

### Phương pháp tính thuế theo thu nhập tính thuế

Là cách tính dùng thuế suất nhân với phần lợi nhuận chịu thuế sau khi đã trừ chi phí.

### Kê khai theo quý hoặc theo tháng

Là chu kỳ mà hộ kinh doanh phải lập tờ khai và nộp thuế cho cơ quan thuế.

## 5. Logic pháp lý hiện hành

### Bước 1: Xác định doanh thu năm để xét ngưỡng

Trước tiên, cần xác định shop có doanh thu năm bao nhiêu.

Đây là bước phân luồng quan trọng nhất vì nó quyết định shop:

- chỉ cần theo dõi doanh thu; hoặc
- phải đi vào luồng khai thuế, nộp thuế.

### Bước 2: Kiểm tra mốc 500 triệu đồng/năm

Nếu doanh thu năm `từ 500.000.000 đồng trở xuống`:

- không thuộc diện nộp thuế GTGT;
- không thuộc diện nộp thuế TNCN từ hoạt động kinh doanh;
- chủ yếu thực hiện nghĩa vụ thông báo doanh thu theo hướng dẫn tương ứng.

Nếu doanh thu năm `trên 500.000.000 đồng`:

- bắt đầu phát sinh nghĩa vụ thuế;
- hệ thống phải chuyển sang bước xác định phương pháp tính thuế GTGT và TNCN.

### Bước 3: Xác định thuế GTGT

Đối với hộ kinh doanh, cá nhân kinh doanh có doanh thu năm trên `500 triệu đồng`, thuế GTGT được tính theo phương pháp trực tiếp trên doanh thu.

Công thức business:

`Thuế GTGT = Tỷ lệ % theo ngành nghề x Doanh thu tính thuế GTGT`

Ý nghĩa business:

- thuế GTGT vẫn bám vào doanh thu;
- tỷ lệ áp dụng không cố định, mà phụ thuộc nhóm ngành nghề;
- đây là phần khá phù hợp để hệ thống hiển thị nhanh trên dashboard.

### Bảng nhóm ngành và tỷ lệ GTGT


| Nhóm ngành | Ví dụ tỷ lệ GTGT thường gặp | Ghi chú |
|---|---:|---|
| Phân phối, cung cấp hàng hóa | 1% | Dùng cho shop bán hàng hóa |
| Dịch vụ, xây dựng không bao thầu nguyên vật liệu | 5% | Dùng cho nhóm thiên về dịch vụ |
| Sản xuất, vận tải, dịch vụ gắn với hàng hóa, xây dựng có bao thầu nguyên vật liệu | 3% | Dùng khi có yếu tố sản xuất, vận tải hoặc gắn với hàng hóa |
| Hoạt động kinh doanh khác | 2% | Chỉ dùng khi không thuộc các nhóm trên |


### Bước 4: Xác định thuế TNCN

#### Trường hợp doanh thu năm trên 500 triệu đến 3 tỷ đồng

**Cách 1: Tính trên doanh thu tính thuế**

`Thuế TNCN = Tỷ lệ % theo ngành nghề x Doanh thu tính thuế`

Trong đó:

`Doanh thu tính thuế = Phần doanh thu vượt trên 500.000.000 đồng`

Đây là cách dễ triển khai hơn cho hệ thống vì gần với mô hình rule-based. Tuy nhiên, tỷ lệ TNCN cũng không cố định cho mọi shop mà phụ thuộc nhóm ngành nghề.

**Cách 2: Tính trên thu nhập tính thuế**

`Thuế TNCN = Thu nhập tính thuế x Thuế suất`

Trong đó:

`Thu nhập tính thuế = Doanh thu - Chi phí được trừ`

Với nhóm doanh thu này, thuế suất là:

- `15%` nếu người nộp thuế chọn cách tính theo thu nhập tính thuế.

#### Trường hợp doanh thu năm trên 3 tỷ đồng đến 50 tỷ đồng

Thuế TNCN được tính theo thu nhập tính thuế.

Công thức:

`Thuế TNCN = Thu nhập tính thuế x 17%`

#### Trường hợp doanh thu năm trên 50 tỷ đồng

Thuế TNCN được tính theo thu nhập tính thuế.

Công thức:

`Thuế TNCN = Thu nhập tính thuế x 20%`

### Bước 5: Kỳ kê khai thuế

Về mặt vận hành, hệ thống nên giải thích thêm cho người dùng:

- GTGT: nếu doanh thu năm `từ 50 tỷ đồng trở xuống` thì thường kê khai theo quý; nếu `trên 50 tỷ đồng` thì kê khai theo tháng.
- TNCN theo phương pháp trên doanh thu: thường đi cùng chu kỳ kê khai với GTGT.
- TNCN theo phương pháp trên thu nhập tính thuế: có bước tạm nộp trong năm và quyết toán năm.

## 6. Bảng diễn giải 

| Tình huống | Cách hiểu | Hướng xử lý trên hệ thống |
|---|---|---|
| Doanh thu năm `<= 500 triệu` | Chưa phát sinh nghĩa vụ GTGT và TNCN từ kinh doanh | Hiển thị trạng thái dưới ngưỡng |
| Doanh thu năm `> 500 triệu` và `<= 3 tỷ` | Phát sinh nghĩa vụ thuế, cần chọn đúng phương pháp TNCN | Hiển thị cảnh báo và giải thích phương pháp |
| Doanh thu năm `> 3 tỷ` | Mức nghĩa vụ thuế cao hơn, TNCN đi theo hướng thu nhập tính thuế | Hiển thị cảnh báo mức doanh thu cao |

## 7. Ví dụ theo một nhóm ngành cụ thể

Ví dụ minh họa cho `nhóm phân phối, cung cấp hàng hóa`, không áp dụng chung cho mọi ngành nghề.

Giả sử một shop bán hàng hóa có doanh thu tính thuế trong năm là `1.200.000.000 đồng`.

### Thuế GTGT cho nhóm phân phối, cung cấp hàng hóa

Nếu hoạt động đã được map đúng vào nhóm phân phối, cung cấp hàng hóa thì có thể áp dụng tỷ lệ GTGT `1%`:

`Thuế GTGT = 1% x 1.200.000.000 = 12.000.000 đồng`

### Thuế TNCN theo phương pháp trên doanh thu cho cùng nhóm ngành

Phần doanh thu vượt ngưỡng:

`1.200.000.000 - 500.000.000 = 700.000.000 đồng`

Nếu người nộp thuế chọn phương pháp tính trên doanh thu và ngành nghề thuộc nhóm phân phối, cung cấp hàng hóa thì có thể áp dụng tỷ lệ TNCN `0,5%`:

`Thuế TNCN = 0,5% x 700.000.000 = 3.500.000 đồng`

### Tổng số thuế theo cách tính này

`Tổng thuế = 12.000.000 + 3.500.000 = 15.500.000 đồng`

Lưu ý:

- ví dụ này chỉ minh họa cho một nhóm ngành cụ thể và cho phương pháp tính trên doanh thu;
- không thay thế phương pháp tính theo thu nhập tính thuế;
- khi làm báo cáo, cần nói rõ đang minh họa theo nhóm ngành nào và theo phương pháp nào.

## 8. Logic MVP mà hệ thống hiện đang dùng để demo

Trong MVP, hệ thống đang có xu hướng dùng một luồng rút gọn:

1. Nhận dữ liệu từ CSV và OCR hóa đơn.
2. Tạo một chỉ số doanh thu vận hành hoặc doanh thu ước tính để phục vụ dashboard.
3. So sánh với ngưỡng `500 triệu` để đưa ra cảnh báo nhanh.
4. Áp một bộ rule rút gọn theo nhóm ngành để hiển thị `tax preview`.
5. Khi người dùng sửa số tiền OCR, hệ thống tính lại preview và cập nhật cảnh báo ngay trên màn hình.

### Công thức rút gọn đang phù hợp cho demo

`Doanh thu vận hành ước tính = Doanh thu trên sàn - Phí sàn - Hoàn trả`

`Doanh thu năm ước tính = Doanh thu vận hành ước tính x (12 / số tháng dữ liệu)`


- phần `Legal Logic` mô tả đúng khung pháp lý hiện hành;
- phần `System Implementation` mô tả bản MVP đang dùng mô hình rút gọn để dự báo nhanh và hỗ trợ cảnh báo.

## 9. Các lưu ý

- Sản phẩm v1 là hệ thống hỗ trợ theo dõi, cảnh báo và giải thích nghĩa vụ thuế, chưa phải hệ thống quyết toán thuế đầy đủ.
- OCR và correction flow phục vụ đối soát dữ liệu và cập nhật lại số preview theo thời gian thực.



