# Scaify Pitch Deck - Slide Breakdown chi tiết

> **Đồng bộ:** Professional **299.000đ/tháng**; ngưỡng thuế **68/2026** (cập nhật **141/2026**); Workspace/API = **Phase 3**.

Tài liệu này diễn giải lại deck thành từng slide rõ ràng, dựa trên:

- [`pitch_deck_complete.md`](./pitch_deck_complete.md)
- [`pitch_deck_appendix.md`](./pitch_deck_appendix.md)

Mục tiêu là làm rõ:

- mỗi slide nói gì
- số liệu nào cần nhấn mạnh
- ý nghĩa của từng số liệu khi trình bày

---

## Slide 1: Mở đầu - SCQA

### Nội dung chính

Scaify mở bằng câu chuyện:

- người bán online tại Việt Nam đang kinh doanh qua website, Facebook, Zalo và các kênh không có chức năng thanh toán
- dữ liệu bán hàng bị phân tán ở CSV, Excel, screenshot, biên nhận, sao kê và PDF
- mỗi kỳ họ phải tự gom, tự đối chiếu và tự đoán file nào còn thiếu
- Scaify giải quyết bài toán đó bằng lớp đối soát và chuẩn bị hồ sơ trước kê khai

### Số liệu cần nhấn mạnh

- quy mô vấn đề là hàng trăm nghìn đến hàng triệu người bán online
- dữ liệu đầu vào không tập trung ở một hệ thống thanh toán duy nhất
- pain point chính là dữ liệu rời rạc và thiếu một lớp chuẩn hóa trước khi vào kế toán hoặc kê khai

### Ý nghĩa thuyết trình

Slide này không cần quá nhiều số liệu cứng. Mục tiêu là cho người nghe hiểu ngay:

1. vấn đề rất thật
2. pain point có tính lặp lại
3. Scaify xuất hiện đúng chỗ trống đó

---

## Slide 2: Vấn đề

### Nội dung chính

Người bán đang phải:

- gom dữ liệu từ CSV / Excel / screenshot / PDF / biên nhận
- rà soát doanh thu, hoàn trả, giảm trừ, chứng cứ giao dịch
- chuẩn bị hồ sơ theo kỳ, theo shop, theo loại chứng từ
- tự đọc cảnh báo và đoán nguyên nhân lệch

### Số liệu cần nhấn mạnh

Phần này thiên về mô tả công việc thủ công hơn là số liệu định lượng. Nếu trình bày, nên nhấn:

- mỗi kỳ phải xử lý nhiều loại file khác nhau
- dữ liệu thường nằm ngoài một hệ thống duy nhất
- không có một bước chuẩn hóa tự động trước khi vào kế toán

### Ý nghĩa thuyết trình

Người nghe cần cảm nhận rằng:

- vấn đề không phải “thiếu phần mềm”
- mà là “thiếu một lớp đơn giản để gom và làm sạch dữ liệu”

---

## Slide 3: Giải pháp

### Nội dung chính

Scaify là lớp đối soát và chuẩn bị hồ sơ thuế cho người bán trên nền tảng không có chức năng thanh toán.

### Scaify làm gì

1. Upload dữ liệu bán hàng từ CSV/Excel và chứng cứ giao dịch
2. OCR/VLM đọc hóa đơn, biên nhận, screenshot, file hoàn trả
3. Đối soát doanh thu, hoàn trả, giảm trừ và chứng cứ theo kỳ
4. Gắn cảnh báo khi có chênh lệch, thiếu file hoặc file cần xác nhận lại
5. Lưu tài liệu vào khu Hồ sơ / Chứng từ
6. Tạo báo cáo tháng/năm và checklist hồ sơ
7. Giải thích cảnh báo bằng ngôn ngữ dễ hiểu qua **Kaify Bot** (RAG)

### Số liệu cần nhấn mạnh

Ở slide này, số liệu chưa phải trọng tâm. Nhưng có 2 chi tiết định lượng cần nhắc:

- cảnh báo theo ngưỡng
- dùng được với nhiều loại file đầu vào: CSV, Excel, ảnh, PDF, screenshot

### Ý nghĩa thuyết trình

Slide này trả lời câu hỏi: “Scaify khác gì Excel hoặc phần mềm kế toán?”

- Scaify không thay thế kế toán
- Scaify tập trung vào lớp trước kế toán
- Scaify làm đối soát, giải thích và lưu hồ sơ

---

## Slide 4: Trải nghiệm sản phẩm

### Nội dung chính

Luồng chính gồm:

1. Upload
2. Phân loại
3. Đối soát
4. Lưu trữ
5. Kết quả

### Chi tiết theo từng bước

#### 1. Upload

- người dùng chọn kỳ, shop, loại chứng từ
- tải CSV/Excel và file chứng cứ lên hệ thống

#### 2. Phân loại

- OCR/VLM nhận diện hóa đơn, biên nhận, screenshot, file hoàn trả, chứng cứ giao dịch
- hệ thống gắn tag theo loại tài liệu và trạng thái

#### 3. Đối soát

- so sánh dữ liệu bán hàng với chứng cứ
- phát hiện chênh lệch, thiếu file, file mờ, dữ liệu trùng

#### 4. Lưu trữ

- lưu vào khu Hồ sơ / Chứng từ
- filter theo kỳ, loại chứng từ, shop, trạng thái

#### 5. Kết quả

- báo cáo tháng/năm
- checklist hồ sơ
- cảnh báo và giải thích

### Số liệu cần nhấn mạnh

Ở slide này không có số tài chính, nhưng có thể nhấn:

- luồng end-to-end chỉ trong một lần upload
- người dùng không cần đổi quy trình bán hàng
- các file đầu vào là những loại file phổ biến nhất trong thực tế

---

## Slide 5: Vì sao giải pháp này đáng tin cậy

### Nội dung chính

Kiến trúc kỹ thuật gồm:

- Frontend: React + Vite
- Backend: FastAPI
- OCR/VLM: đọc ảnh, PDF, screenshot, biên nhận
- Reconciliation engine: đối chiếu CSV với chứng cứ
- Rule engine: cảnh báo theo ngưỡng và trạng thái dữ liệu
- Kaify Bot (RAG API): giải thích cảnh báo và căn cứ pháp lý
- Database: lưu hồ sơ, phiên xử lý, audit log

### Số liệu cần nhấn mạnh

Không có số tiền ở slide này, nhưng nên nhấn mạnh:

- hệ thống có traceability
- có audit log
- có thể chạy với dữ liệu thực tế đang có sẵn

### Ý nghĩa thuyết trình

Slide này cho thấy Scaify không chỉ là ý tưởng, mà đã có khung kỹ thuật để vận hành thật.

---

## Slide 6: Tại sao cần làm ngay bây giờ

### Nội dung chính

Ba lực đẩy đang hội tụ:

1. Áp lực tuân thủ tăng
2. Dữ liệu phi cấu trúc vẫn là vấn đề lớn
3. AI đã đủ rẻ để làm OCR + đối soát

### Số liệu và tín hiệu cần nhấn mạnh

Từ appendix:

- hơn `5 triệu` người bán online
- hơn `62%` người tiêu dùng Việt mua qua mạng xã hội ít nhất `1 lần/tháng`
- doanh số `4 sàn lớn` năm 2025 khoảng `429.700 tỷ đồng`
- số shop hoạt động khoảng `601.800`

### Ý nghĩa thuyết trình

Đây là slide “why now”.

Bạn nên nói theo mạch:

1. thị trường đủ lớn
2. hành vi người dùng đang phân mảnh
3. AI đủ rẻ để làm sản phẩm
4. timing đang thuận

---

## Slide 7: Thị trường và khác biệt

### Nội dung chính

Scaify đứng ở lớp:

- không phải tạo đơn / bán hàng
- không phải kế toán đầy đủ
- không phải OCR rời rạc
- mà là đối soát dữ liệu đầu vào, lưu hồ sơ và giải thích

### Số liệu và điểm nhấn

Từ bảng positioning:

- dữ liệu phi cấu trúc: Scaify mạnh nhờ OCR/VLM
- giải thích cho non-expert: Scaify có Explain Tax + Kaify Bot
- lớp trước kê khai: Scaify là trực tiếp

### So với Excel / Sheet

| Tiêu chí | Scaify MVP | Excel / Sheet | Kế toán truyền thống |
|---|---|---|---|
| Focus non-payment | Có | Không chuẩn hóa | Không tối ưu self-reported |
| Đối soát CSV vs chứng cứ | Có | Thủ công | Theo nghiệp vụ |
| Explainability | Có | Không | Ít cho seller nhỏ |

### Ý nghĩa thuyết trình

Slide này làm rõ khác biệt:

- Excel thủ công
- kế toán nặng
- Scaify là lớp gọn, chuyên sâu cho pre-accounting

---

## Slide 8: Mô hình kinh doanh

### Nội dung chính

Hai nhóm khách hàng:

1. Kế toán dịch vụ / agency
2. Người bán online có nhiều nguồn dữ liệu

### Cách thu tiền

- Freemium
- Subscription
- Agency plan
- Add-on

### Số liệu cần nhấn mạnh

Từ appendix và landing:

- **Starter (Free):** `10–20 lượt upload/tháng`, 1 shop
- **Professional:** **`299.000đ/tháng`** — gói chốt hiện tại trên landing
- **Biên dài hạn:** `199.000–499.000đ/tháng` (roadmap `08-commercialization-roadmap.md`)
- **Business:** Workspace + API, báo giá — *(Phase 3)*

### Ý nghĩa thuyết trình

Slide này trả lời:

- ai trả tiền?
- trả theo mô hình gì?
- doanh thu tăng từ đâu?

---

## Slide 9: Traction và hiện trạng

### Nội dung chính

Hiện tại:

- UI và backend đã chạy
- có luồng upload, OCR, đối soát và cảnh báo
- có khu lưu trữ hồ sơ / chứng từ
- có Kaify Bot (RAG) giải thích luật — cần RAG API (cổng 8001) khi chạy local
- có pipeline multi-agent

### Số liệu cần nhấn mạnh

- mục tiêu `3 - 6 tháng`
- pilot với `50 khách hàng thật`
- tăng độ chính xác OCR / phân loại tài liệu

### Ý nghĩa thuyết trình

Slide này phải cho thấy:

- Scaify không chỉ là concept
- có sản phẩm chạy được
- giai đoạn kế tiếp là pilot có kiểm chứng

---

## Slide 10: Roadmap

### Nội dung chính

3 chặng tiếp theo:

1. Pilot
2. Hoàn thiện workflow
3. Mở rộng

### Chi tiết số liệu và mục tiêu

#### Chặng 1: Pilot

- onboard shop thật và agency thật
- kiểm tra OCR / đối soát
- rà lại các loại file phổ biến nhất

#### Chặng 2: Hoàn thiện workflow

- làm rõ Upload và Hồ sơ / Chứng từ
- thêm filter, tag, trạng thái, version history
- tối ưu báo cáo tháng và năm

#### Chặng 3: Mở rộng *(Phase 3 — lộ trình)*

- workspace cho agency
- export hồ sơ chuẩn hóa
- API / tích hợp bên ngoài (MISA, Kiot, Sapo, Nhanh.vn) nếu cần

### Ý nghĩa thuyết trình

Roadmap phải dẫn về milestone huy động:

- pilot xong
- có case study
- có dữ liệu traction để đi vòng tiếp theo

---

## Slide 11: The Ask

### Nội dung chính

Scaify cần:

| Hạng mục | Nội dung |
|---|---|
| Số tiền | `500.000.000 VND` |
| Mục tiêu | `Pilot 50 khách hàng thật` |
| Thời gian | `6 tháng` |
| Kỳ vọng | Hoàn thiện sản phẩm và chứng minh nhu cầu thực tế |

### Phân bổ nguồn lực

- `30%`: kỹ thuật và sản phẩm
- `25%`: pilot và user research
- `20%`: OCR / AI / hạ tầng
- `15%`: pháp lý / tư vấn / kiểm chứng nghiệp vụ
- `10%`: vận hành và chi phí khác

### Diễn giải số liệu

Nếu quy đổi:

- `30%` của `500 triệu` = `150 triệu`
- `25%` của `500 triệu` = `125 triệu`
- `20%` của `500 triệu` = `100 triệu`
- `15%` của `500 triệu` = `75 triệu`
- `10%` của `500 triệu` = `50 triệu`

### Ý nghĩa thuyết trình

Đây là slide chốt:

- số tiền không quá lớn
- mục tiêu đủ cụ thể
- thời gian ngắn để giảm rủi ro
- có thể đo được kết quả

---

## Slide 12: Kết luận

### Nội dung chính

Thông điệp kết:

> Người bán online không thiếu dữ liệu. Họ thiếu một lớp hệ thống đủ đơn giản để biến dữ liệu rời rạc thành hồ sơ sạch, có thể rà soát lại và sẵn sàng cho kỳ kê khai.

### Kết luận chốt

**Scaify = đối soát + lưu hồ sơ + giải thích + chuẩn bị trước khi kê khai**

### Ý nghĩa thuyết trình

Slide cuối cần làm rõ:

- Scaify không thay thế kế toán
- Scaify là lớp tiền kế toán
- Scaify giải quyết pain point thật

---

## Appendix Slide A1: Why Now

### Dữ liệu chính

- khung pháp lý và thuế TMĐT 2025-2026 đang siết đối chiếu chứng từ
- social commerce khiến dữ liệu bị phân tán qua Facebook, Zalo, TikTok, website cá nhân
- OCR/VLM và agent pipeline đã đủ rẻ để thương mại hóa

### Thông điệp

Scaify nằm đúng giao điểm giữa:

1. dữ liệu rời rạc
2. áp lực tuân thủ
3. chi phí AI đủ thấp

---

## Appendix Slide A2: Market Size

### Số liệu cần đọc rõ

- `hơn 5 triệu` người bán online
- `hơn 62%` người tiêu dùng Việt mua qua mạng xã hội ít nhất `1 lần/tháng`
- `429.700 tỷ đồng` là doanh số 4 sàn lớn năm 2025
- `601.800` shop hoạt động

### Cách dùng trong pitch

Nên dùng để chứng minh:

- thị trường lớn
- hành vi mua sắm đa kênh
- có nhu cầu thật cho lớp pre-accounting

---

## Appendix Slide A3: Vấn đề thị trường

### Ý chính

- không có settlement tự động từ các nền tảng chỉ tiếp thị hoặc tự thu tiền
- seller phải tự ghi và tự khớp chứng từ
- CSV và chứng cứ giao dịch thường lệch nhau
- dữ liệu rời rạc nằm ngoài báo cáo sàn

### Ý nghĩa

Đây là lý do Scaify cần tồn tại.

---

## Appendix Slide A4: Giải pháp (MVP)

### Số liệu và nguyên tắc

- `net_revenue = revenue_raw`
- không offset theo kiểu settlement có thanh toán
- Explain Tax là lớp giải thích, không phải kê khai thay
- rule lệch phải có log và trạng thái review

### Nội dung sản phẩm

- đối soát CSV với chứng cứ giao dịch
- OCR/VLM đọc hóa đơn, biên nhận, screenshot, file hoàn trả
- cảnh báo lệch dữ liệu theo ngưỡng
- Kaify Bot giải thích
- lưu hồ sơ theo kỳ, theo shop, theo loại chứng từ
- audit log cho chỉnh sửa

---

## Appendix Slide A5: Competitive positioning

### Định vị so sánh

| Tiêu chí | MISA AMIS Kế toán | KiotViet | Sapo | Nhanh.vn | Scaify |
|---|---|---|---|---|---|
| Định vị | Kế toán online | Quản lý bán hàng / POS | Bán đa kênh / social | Vận hành shop đa kênh | Lớp AI tiền kế toán |
| Vấn đề trọng tâm | Hạch toán, báo cáo | Bán, kho, đơn | Inbox, đơn, đa kênh | Đơn, kho, chat, vận chuyển | Dữ liệu rời, đối soát, chứng cứ, giải thích |
| Dữ liệu phi cấu trúc | Hạn chế | Hạn chế | Hạn chế | Hạn chế | Mạnh nhờ OCR/VLM |
| Giải thích cho non-expert | Thiên báo cáo KT | Báo cáo bán hàng | Báo cáo đơn | Báo cáo vận hành | Explain Tax + Kaify Bot |
| Lớp trước kê khai | Có nếu đã vào sổ | Gián tiếp | Gián tiếp | Gián tiếp | Trực tiếp |

### Ý nghĩa

Scaify không cạnh tranh trực diện ở POS hay kế toán tổng quát. Scaify chiếm lớp trước kê khai.

---

## Appendix Slide A6: Bảng so sánh tài chính Scaify vs đối thủ

**Không lặp bảng tại đây** — dùng file [`pitch_deck_appendix.md`](./pitch_deck_appendix.md) mục **§6** hoặc [`../go-to-market/04-financial-analysis.md`](../go-to-market/04-financial-analysis.md).

### Khi trình bày, nhấn 4 ý

1. **Professional 299K/tháng** — giá trên landing; rẻ hơn nhiều so với POS/kế toán tổng hợp cho đúng pain point.
2. **Starter Free** — 10–20 upload/tháng, mở phễu.
3. **Kaify Bot + Explain Tax** — khác biệt giải thích, không chỉ báo cáo.
4. Giá đối thủ trong bảng là **tham khảo**, cần verify trước khi trích dẫn số cứng.

---

## Appendix Slide A7: Gọi vốn & định giá

### Số liệu cần nhấn mạnh

- mức gọi: `500.000.000 VND`
- mục tiêu: `pilot 50 khách hàng thật`
- thời gian: `6 tháng`
- dilution: minh họa theo tỷ lệ `500M / pre-money`

### Thông điệp

Đây là vòng pilot để chứng minh traction, không phải định giá cố định pháp lý.

---

## Appendix Slide A8: CTA hậu trường

### Nội dung

1. Thảo luận `30 phút` về thesis non-payment + compliance + AI tiền kế toán
2. Giới thiệu `3-5 seller` hoặc `1 agency` để pilot có kiểm soát
3. Thống nhất milestone, governance và cách đo traction trước khi chốt vòng tiếp theo

### Ý nghĩa

CTA này dùng khi mentor hoặc nhà đầu tư muốn đi sâu hơn sau pitch chính.
