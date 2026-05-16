# Scaify - Pitch Deck Hoàn Chỉnh

## Đối soát và chuẩn bị hồ sơ thuế cho người bán trên nền tảng không có chức năng thanh toán

**Giai đoạn:** Seed  
**Sản phẩm:** MVP đã chạy  
**Mục tiêu:** gọi 500M VND để pilot 50 khách hàng thật

---

## Phần A - Deck trình chiếu

## Slide 1: Mở đầu - SCQA

> **S** - Hàng trăm nghìn người bán online tại Việt Nam đang kinh doanh qua website, Facebook, Zalo và các kênh không có chức năng thanh toán.
>
> **C** - Dữ liệu bán hàng của họ bị phân tán ở CSV, Excel, screenshot, biên nhận, sao kê và file PDF rời rạc. Mỗi kỳ phải tự gom, tự đối chiếu, tự đoán file nào còn thiếu.
>
> **Q** - Làm sao để biến dữ liệu bán hàng rời rạc thành bộ hồ sơ sạch, dễ rà soát và sẵn sàng cho kỳ kê khai?
>
> **A** - **Scaify**: lớp đối soát và chuẩn bị hồ sơ trước kê khai. Người dùng upload dữ liệu bán hàng và chứng cứ giao dịch, hệ thống tự đọc, phân loại, đối soát và giải thích chỗ lệch.

## Slide 2: Vấn đề

### Người bán đang phải làm quá nhiều việc thủ công

| Bước | Thực tế hiện tại | Vấn đề |
|---|---|---|
| Gom dữ liệu | Lấy CSV/Excel từ nhiều nguồn, tìm lại screenshot, file PDF, biên nhận | Dữ liệu rời rạc, thiếu cấu trúc |
| Rà soát | So doanh thu, hoàn trả, giảm trừ, chứng cứ giao dịch | Mất thời gian, dễ bỏ sót |
| Chuẩn bị hồ sơ | Sắp xếp theo kỳ, theo shop, theo loại chứng từ | Khó tra cứu lại khi đến kỳ quyết toán |
| Giải thích lệch | Tự đọc cảnh báo và suy luận nguyên nhân | Không rõ file nào cần sửa, file nào có thể dùng |

### Nỗi đau thực tế

> Người bán không thiếu dữ liệu. Họ thiếu một lớp hệ thống đủ đơn giản để biến dữ liệu rời rạc thành hồ sơ có thể rà soát lại nhanh.

## Slide 3: Giải pháp

### Scaify là gì?

**Scaify là lớp đối soát và chuẩn bị hồ sơ thuế cho người bán trên nền tảng không có chức năng thanh toán.**

### Scaify làm gì

1. Upload dữ liệu bán hàng từ CSV/Excel và các chứng cứ giao dịch.
2. Tự động đọc và phân loại tài liệu bằng OCR/VLM.
3. Đối soát doanh thu, hoàn trả, giảm trừ và chứng cứ theo kỳ.
4. Gắn cảnh báo khi có chênh lệch, thiếu file hoặc file cần xác nhận lại.
5. Lưu tài liệu vào khu **Hồ sơ / Chứng từ** để user truy xuất lại khi đến kỳ.
6. Tạo báo cáo tháng/năm và checklist hồ sơ.
7. Giải thích cảnh báo bằng ngôn ngữ dễ hiểu qua RAG bot tra cứu căn cứ.

### Scaify không phải

- Không phải phần mềm kế toán đầy đủ
- Không phải POS / phần mềm tạo đơn
- Không phải dịch vụ kê khai thay thế chuyên gia
- Không phải công cụ nộp thuế trực tiếp

## Slide 4: Trải nghiệm sản phẩm

### Luồng chính

**1. Upload**
- Người dùng chọn kỳ, shop, loại chứng từ
- Tải CSV/Excel và file chứng cứ lên hệ thống

**2. Phân loại**
- OCR/VLM tự nhận diện hóa đơn, biên nhận, screenshot, file hoàn trả, chứng cứ giao dịch
- Hệ thống gắn tag theo loại tài liệu và trạng thái

**3. Đối soát**
- So sánh dữ liệu bán hàng với chứng cứ
- Phát hiện chênh lệch, thiếu file, file mờ, dữ liệu trùng

**4. Lưu trữ**
- Lưu vào khu **Hồ sơ / Chứng từ**
- Có filter theo kỳ, loại chứng từ, shop, trạng thái

**5. Kết quả**
- Báo cáo tháng / năm
- Checklist hồ sơ
- Cảnh báo và giải thích

## Slide 5: Vì sao giải pháp này đáng tin cậy

### Kiến trúc kỹ thuật gọn, đủ để vận hành thật

- **Frontend**: React + Vite
- **Backend**: FastAPI
- **OCR/VLM**: đọc ảnh, PDF, screenshot, biên nhận
- **Reconciliation engine**: đối chiếu dữ liệu CSV với chứng cứ
- **Rule engine**: cảnh báo theo ngưỡng và trạng thái dữ liệu
- **RAG bot**: giải thích cảnh báo và căn cứ pháp lý
- **Database**: lưu hồ sơ, phiên xử lý, audit log

### Điểm mạnh

- Không yêu cầu người dùng đổi quy trình bán hàng
- Có thể chạy với dữ liệu thực tế đang có sẵn
- Có traceability: file nào ra kết quả nào, vì sao

## Slide 6: Tại sao cần làm ngay bây giờ

### Ba lực đẩy đang hội tụ

1. **Áp lực tuân thủ tăng**
   - Người bán online phải chuẩn bị dữ liệu sạch hơn khi làm việc với cơ quan thuế và kế toán.

2. **Dữ liệu phi cấu trúc vẫn là vấn đề lớn**
   - CSV, ảnh chụp, biên nhận, sao kê, PDF vẫn là nguồn dữ liệu phổ biến nhất.

3. **AI giờ đã đủ rẻ để làm OCR + đối soát**
   - VLM/OCR không còn là “demo cho vui”, mà có thể dùng để tạo giá trị thật.

### Kết luận

> Đây là thời điểm phù hợp để xây một lớp AI chuyên xử lý dữ liệu đầu vào trước khi người dùng chuyển sang bước kê khai hoặc bàn giao cho kế toán.

## Slide 7: Thị trường và khác biệt

### Scaify đứng ở đâu?

| Lớp giải quyết | Công cụ hiện có | Scaify |
|---|---|---|
| Tạo đơn / bán hàng | POS, sàn, CRM | Không |
| Ghi sổ kế toán | Phần mềm kế toán | Không thay thế |
| Đối soát dữ liệu đầu vào | Excel / thủ công | **Có** |
| Đọc chứng cứ giao dịch | OCR rời rạc | **Có** |
| Lưu hồ sơ theo kỳ | Thường phải tự sắp xếp | **Có** |
| Giải thích cảnh báo | Hầu như không có | **Có** |

### Khác biệt cốt lõi

1. Chuyên cho **nền tảng không có chức năng thanh toán**
2. Tập trung vào **đối soát và hồ sơ**, không ôm toàn bộ kế toán
3. Có **RAG bot** để giải thích căn cứ theo ngữ cảnh
4. Có **Hồ sơ / Chứng từ** để tra cứu lại khi đến kỳ

## Slide 8: Mô hình kinh doanh

### Hai nhóm khách hàng chính

#### 1. Kế toán dịch vụ / agency
- Quản lý nhiều shop cùng lúc
- Cần workspace nhiều hồ sơ
- Có nhu cầu lặp lại cao

#### 2. Người bán online có nhiều nguồn dữ liệu
- Tự xử lý dữ liệu theo kỳ
- Cần upload, rà soát, lưu hồ sơ, xuất báo cáo

### Cách thu tiền

- **Freemium**: giới hạn số file / số kỳ / số shop
- **Subscription**: theo shop hoặc workspace
- **Agency plan**: nhiều shop, nhiều user, nhiều quyền
- **Add-on**: lưu hồ sơ dài hạn, export, OCR nâng cao, hỗ trợ ưu tiên

### Mục tiêu

> Biến Scaify thành công cụ dùng theo kỳ với user cuối, và dùng lặp lại với agency/kế toán.

## Slide 9: Traction và hiện trạng

### Hiện tại

- [x] UI và backend đã chạy
- [x] Có luồng upload, OCR, đối soát và cảnh báo
- [x] Có khu lưu trữ hồ sơ / chứng từ
- [x] Có RAG bot giải thích luật
- [x] Có pipeline multi-agent cho CSV, OCR, tax/rule và tổng hợp báo cáo

### Điều chúng tôi đã học

- Người dùng không muốn một dashboard quá nặng.
- Người dùng cần một luồng rõ: upload -> phân loại -> đối soát -> lưu hồ sơ -> xem báo cáo.
- Giá trị mạnh nhất không phải là “xem số”, mà là “tìm lại đúng file và hiểu file đó dùng để làm gì”.

### Mục tiêu 3 - 6 tháng

- Pilot với 50 khách hàng thật
- Tăng độ chính xác OCR / phân loại tài liệu
- Làm mạnh hơn khu Hồ sơ / Chứng từ
- Cải thiện RAG bot theo bối cảnh shop

## Slide 10: Roadmap

### 3 chặng tiếp theo

**Chặng 1: Pilot**
- Onboard shop thật và agency thật
- Kiểm tra độ đúng của OCR / đối soát
- Rà lại các loại file phổ biến nhất

**Chặng 2: Hoàn thiện workflow**
- Làm rõ `Upload` và `Hồ sơ / Chứng từ`
- Thêm filter, tag, trạng thái, version history
- Tối ưu báo cáo tháng và năm

**Chặng 3: Mở rộng**
- Workspace cho agency
- Export hồ sơ chuẩn hóa
- API / tích hợp bên ngoài nếu cần

## Slide 11: The Ask

### Chúng tôi cần

| Hạng mục | Nội dung |
|---|---|
| **Số tiền** | 500.000.000 VND |
| **Mục tiêu** | Pilot 50 khách hàng thật |
| **Thời gian** | 6 tháng |
| **Kỳ vọng** | Hoàn thiện sản phẩm và chứng minh nhu cầu thực tế |

### Phân bổ nguồn lực

- 30%: kỹ thuật và sản phẩm
- 25%: pilot và user research
- 20%: OCR / AI / hạ tầng
- 15%: pháp lý / tư vấn / kiểm chứng nghiệp vụ
- 10%: vận hành và chi phí khác

## Slide 12: Kết luận

> Người bán online không thiếu dữ liệu. Họ thiếu một lớp hệ thống đủ đơn giản để biến dữ liệu rời rạc thành hồ sơ sạch, có thể rà soát lại và sẵn sàng cho kỳ kê khai.
>
> **Scaify là lớp đó.**

**Scaify = đối soát + lưu hồ sơ + giải thích + chuẩn bị trước khi kê khai**

---

## Phần B đã tách sang file riêng

Các nội dung nghiên cứu bổ sung, bảng đối thủ, khung định giá và CTA hậu trường đã được tách sang:

- [pitch_deck_appendix.md](C:\AI VinUni\A20-App-072\docs\pitch_deck_appendix.md)
# Scaify - Pitch Deck Appendix

Tài liệu này chứa phần bổ sung cho deck chính:
- dữ liệu research
- bảng đối thủ
- khung business / valuation minh họa
- CTA hậu trường

Nó **không phải slide trình chiếu chính**, mà là phần hỗ trợ khi mentor hoặc nhà đầu tư hỏi sâu.

---

## 1. Why Now - dữ liệu bổ sung

| Lực đẩy | Diễn giải |
|---|---|
| Khung pháp lý & thuế TMĐT 2025-2026 | Ngưỡng và mức độ đối chiếu chứng từ tăng, khiến nhu cầu chuẩn hóa hồ sơ tăng theo. |
| Social commerce | Người bán ngày càng hoạt động qua Facebook, Zalo, TikTok organic/livestream, website cá nhân; dữ liệu thường không có settlement tự động. |
| AI | OCR/VLM và agent pipeline đã đủ rẻ để làm lớp đối soát, cảnh báo và giải thích. |

**Kết luận:** Scaify nằm đúng giao điểm giữa dữ liệu rời rạc, áp lực tuân thủ và chi phí AI đủ thấp để thương mại hóa.

---

## 2. Market Size - tín hiệu thị trường

| Phân khúc / tín hiệu | Con số & ý nghĩa | Nguồn |
|---|---|---|
| Nhà bán online toàn quốc | Hơn 5 triệu người bán online, gồm hộ kinh doanh và cá nhân | [Thế giới Tiếp thị / Danviet](https://thegioitiepthi.danviet.vn/viet-nam-co-hon-5-trieu-nguoi-ban-hang-online-chua-ke-lan-song-livestream-thuong-mai-d1411788.html) |
| Social commerce | Hơn 62% người tiêu dùng Việt mua qua mạng xã hội ít nhất 1 lần/tháng | [CASK Vietnam](https://www.cask.vn/tin-chi-tiet/vietnam-social-commerce-2025-hanh-vi-mua-hang-moi-cua-nguoi-tieu-dung-va-bai-hoc-cho-trade-marketer) |
| TMĐT tăng trưởng | Doanh số 4 sàn lớn năm 2025 đạt khoảng 429.700 tỷ đồng; số shop hoạt động khoảng 601.800 | [PLO](https://plo.vn/duoi-suc-vi-phi-tang-48000-nha-ban-hang-online-chia-tay-thi-truong-post892298.html), [Vietnambiz](https://vietnambiz.vn/da-tang-cua-shopee-cham-lai-hon-600000-shop-roi-thi-truong-trong-nam-2025-2026114111447976.htm) |
| Hành vi mua sắm đa kênh | Người tiêu dùng không còn chỉ chọn giá rẻ nhất; thương hiệu cần hiện diện đa kênh | [Metric.vn](https://metric.vn/resource/blog/xu-huong-mua-sam-truc-tuyen-2025-nguoi-tieu-dung-khong-con-chon-gia-re-nhat) |

---

## 3. Vấn đề thị trường

- Không có settlement tự động từ các nền tảng chỉ tiếp thị hoặc tự thu tiền.
- Seller phải tự ghi và tự khớp chứng từ.
- CSV và chứng cứ giao dịch thường lệch nhau.
- Dữ liệu rời rạc nằm ngoài báo cáo sàn.

**Ý nghĩa với Scaify:** cần một lớp `pre-filing` để đối soát và lưu hồ sơ trước khi chuyển sang kế toán hoặc kê khai.

---

## 4. Giải pháp (MVP)

Scaify MVP nên được mô tả như sau:

- Đối soát CSV với chứng cứ giao dịch
- OCR/VLM đọc hóa đơn, biên nhận, screenshot, file hoàn trả
- Cảnh báo lệch dữ liệu theo ngưỡng
- Giải thích cảnh báo bằng RAG bot
- Lưu hồ sơ theo kỳ, theo shop, theo loại chứng từ
- Có audit log cho chỉnh sửa

### Các nguyên tắc chính

- `net_revenue = revenue_raw`
- Không offset theo kiểu settlement có thanh toán
- Explain Tax chỉ là lớp giải thích, không phải kê khai thay
- Rule lệch phải có log và trạng thái review

---

## 5. Competitive positioning

| Tiêu chí | MISA AMIS Kế toán | KiotViet | Sapo | Nhanh.vn | Scaify |
|---|---|---|---|---|---|
| Định vị | Kế toán online | Quản lý bán hàng / POS | Bán đa kênh / social | Vận hành shop đa kênh | Lớp AI tiền kế toán |
| Vấn đề trọng tâm | Hạch toán, báo cáo | Bán, kho, đơn | Inbox, đơn, đa kênh | Đơn, kho, chat, vận chuyển | Dữ liệu rời, đối soát, chứng cứ, giải thích |
| Dữ liệu phi cấu trúc | Hạn chế | Hạn chế | Hạn chế | Hạn chế | Mạnh nhờ OCR/VLM |
| Giải thích cho non-expert | Thiên báo cáo KT | Báo cáo bán hàng | Báo cáo đơn | Báo cáo vận hành | Explain Tax + RAG |
| Lớp trước kê khai | Có nếu đã vào sổ | Gián tiếp | Gián tiếp | Gián tiếp | Trực tiếp |

### Scaify so với Excel / sheet

| Tiêu chí | Scaify MVP | Excel / Sheet | Kế toán truyền thống |
|---|---|---|---|
| Focus non-payment | Có | Không chuẩn hóa | Không tối ưu self-reported |
| Đối soát CSV vs chứng cứ | Có | Thủ công | Theo nghiệp vụ |
| Explainability | Có | Không | Ít cho seller nhỏ |

---

## 6. Business model

### Gợi ý giá

| Giai đoạn | Gợi ý |
|---|---|
| Freemium | 10-20 lượt upload/tháng, giới hạn shop |
| Subscription | 199.000 - 499.000 VND/tháng |
| B2B / Add-on | Workspace agency, export, OCR nâng cao, API sau PMF |

### Logic doanh thu

- Người bán nhỏ: dùng theo kỳ, giá thấp, dễ thử
- Agency / kế toán: dùng lặp lại, giá cao hơn, giữ lâu hơn

---

## 7. Gọi vốn & định giá

Phần này chỉ là minh họa để team thảo luận nội bộ, không phải con số chốt pháp lý.

| Khía cạnh | Gợi ý |
|---|---|
| Pre-money | Neo theo milestone pilot; có thể thảo luận theo dải sau traction |
| Dilution | Minh họa theo tỷ lệ 500M / pre-money |
| Công cụ | SAFE / convertible, cap / discount |

---

## 8. CTA hậu trường

1. Thảo luận 30 phút về thesis non-payment + compliance + AI tiền kế toán.
2. Giới thiệu 3-5 seller hoặc 1 agency để pilot có kiểm soát.
3. Thống nhất milestone, governance và cách đo traction trước khi chốt seed.

---

## 9. Ghi chú sử dụng

- Đừng đưa toàn bộ appendix vào deck chính.
- Chỉ lấy những phần cần để trả lời câu hỏi khó.
- Nếu mentor hỏi sâu, ưu tiên:
  - market size
  - competitor
  - business model
  - giải pháp MVP
