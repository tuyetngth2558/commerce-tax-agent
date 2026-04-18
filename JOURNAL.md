# Weekly Journal

Ghi lại hành trình xây dựng sản phẩm mỗi tuần — những gì đã làm, học được gì, AI giúp như thế nào.

> **Cập nhật mỗi cuối tuần** (trước khi tạo PR). Không cần dài, chỉ cần thật.

---

## Template


### WEEKLY UPDATE
## TUẦN 1 - 03/04/2026
Thành viên: Tuyết Nguyễn, Nguyễn Thị Thùy Trang, Trịnh Đức Anh

### Đã làm
•	Tái cấu trúc team.
•	Thiết lập quy trình làm việc: Đề xuất và thống nhất khung giờ họp định kỳ, cách thức quản lý task và vai trò của từng vị trí trong nhóm.
•	Nghiên cứu thị trường (Market Research): Sử dụng công cụ (SEMRush) để phân tích keyword định lượng, xác định xu hướng người dùng. Phân tích sơ bộ danh sách 200 đề tài để sàng lọc các phương án khả thi.
•	Xây dựng bộ tiêu chí đánh giá (Decision Matrix): Đưa ra 05 tiêu chí cốt lõi để chọn đề tài: Skill-set, Pain point, Market Research (TAM/SAM/SOM), Data Validation và Technical Feasibility.
### Kế hoạch tuần tới
•	Chốt đề tài mục tiêu (Deadline: Trước Chủ Nhật): Hoàn tất phân tích các ý tưởng còn lại trên bộ tiêu chí đã thống nhất để đưa ra lựa chọn cuối cùng.
•	Xây dựng Roadmap & Milestone: Phân rã tiến độ theo sườn chương trình (Tuần 2: MVP, Tuần 3: Core features) dựa trên đề tài đã chọn.
•	Triển khai khảo sát (Validation): Thiết lập Survey người dùng để lấy số liệu thực tế, kiểm chứng tính cấp thiết của Pain point.
•	Kỹ thuật: Setup môi trường làm việc chung, cấu hình dự án cơ bản và làm quen với các công cụ AI (Claude Code, Cursor). Thực hiện các task nền tảng như Memory implementation (lưu trữ lịch sử hội thoại) và xây dựng Agent loop cơ bản.
### Khó khăn hiện tại
•	Thời gian chốt đề tài: Việc thảo luận và đối chiếu giữa 5 tiêu chí (đặc biệt là market research) mất nhiều thời gian hơn dự kiến do team muốn đảm bảo tính thực tế của sản phẩm.
•	Dữ liệu thực tế: Gặp thách thức trong việc thu thập số liệu định lượng về TAM/SAM/SOM cho các thị trường ngách trong thời gian ngắn.
•	Thích nghi: Member mới cần thời gian ngắn để nắm bắt khối lượng thảo luận và công cụ kỹ thuật mà team đã thống nhất từ trước.

## TUẦN 2 - 10/04/2026

**Thành viên:** Tuyết Nguyễn, Nguyễn Thị Thùy Trang, Trịnh Đức Anh

### Đã làm

**Pivot chiến lược:**  
Quyết định chuyển hướng sang dự án **SCAI – Social Commerce AI Agent**. Hoàn thiện báo cáo Research chuyên sâu, xác định 03 điểm chạm khách hàng sẵn sàng chi trả:
- Đối soát đa nguồn  
- Giải thích pháp lý có trích dẫn  
- Cảnh báo rủi ro  

**Chi tiết hóa Scope MVP:**  
Thu hẹp phạm vi triển khai vào sàn Shopee để tối ưu hóa logic đối soát đơn hàng và quyết toán thuế cho hộ kinh doanh.

**Xây dựng hạ tầng dữ liệu:**
- Thu thập và chuẩn hóa bộ Dataset Mock thực chiến: văn bản luật thuế TMĐT

**Xây dựng bộ công cụ (Agentic Tools) chuyên biệt**
- *search_legal_database*
  Truy vấn kho văn bản pháp luật thuế TMĐT để trích dẫn điều khoản.
- *calculate_tax_logic* 
  Tool tính toán số thuế phải nộp dựa trên doanh thu thực nhận sau khấu trừ.
- *cross_check_revenue* 
  Đối soát tự động giữa dữ liệu sàn (Shopee) và dữ liệu hóa đơn (OCR).
- *generate_tax_report*  
  Xuất báo cáo tổng hợp rủi ro và số liệu quyết toán.

**Phát triển kỹ thuật (Prototype V1):**
- Thiết lập kiến trúc Multi-agent V1:

### Kế hoạch tuần tới

**Phát triển Core Features:**
- Tối ưu hóa thuật toán Matching giữa dữ liệu OCR hóa đơn và dữ liệu CSV sàn  
- Mục tiêu đạt độ chính xác >95%  

**Phát triển UI/UX:**

**Automation Workflow:**
- Phát triển luồng xử lý tự động từ:
  - Upload chứng từ  
  → Xử lý  
  → Xuất báo cáo thuế real-time

### Khó khăn hiện tại

**Độ phức tạp của dữ liệu sàn:**
- Các loại phí ẩn và logic khấu trừ của Shopee rất phức tạp  
- Gây khó khăn cho việc tự động hóa đối soát (Reconciliation)  

**Tối ưu RAG:**
- Yêu cầu trích dẫn chính xác tuyệt đối điều khoản pháp luật  
- Đòi hỏi kỹ thuật chunking dữ liệu chi tiết  
- Tránh hiện tượng hallucination  

**Áp lực thời gian:**
- Cần gấp rút để kịp milestone demo  

### AI tool đã dùng

| Tool | Dùng để làm gì | Kết quả |
| ---- | ------ | ------- |
| Claude Code  | Thiết kế Sliding Window Memory và review code cho các Agent Tool chuyên biệt. | Phát hiện các edge case khi tool thuế throw exception, giúp hệ thống không bị crash.                    |


## TUẦN 3 - 17/04/2026

**Thành viên:** Nguyễn Thị Tuyết, Nguyễn Thị Thùy Trang, Trịnh Đức Anh

### Đã làm

**Hoàn thiện UI/UX Core (Tuyết):**
- Dựng xong bộ khung Frontend chuyên nghiệp (Next.js/Tailwind CSS) gồm:
  - Dashboard 3 chỉ số vàng  
  - Màn hình Upload kéo thả  
  - Hệ thống Modal/Popup cảnh báo rủi ro  
- Tích hợp thành công:
  - Biểu đồ phân tích (Recharts)  
  - Form chỉnh sửa dữ liệu để chuẩn hóa kết quả từ Agent  

**Nâng cấp Kiến trúc Multi-agent (Đức Anh):**
- Chuyển đổi hệ thống sang kiến trúc Multi-agent sử dụng LangGraph:
  - Quản lý trạng thái (state)  
  - Điều phối luồng (orchestration) giữa các Agent (Tax Agent, Financial Agent)  
- Chốt:
  - Danh sách API Endpoints  
  - Cấu trúc dữ liệu JSON đồng nhất giữa FE và BE  
- Cho phép “thông luồng” dữ liệu thật  

**Tối ưu hóa Pipeline OCR (Trang):**
- Thay đổi chiến lược kỹ thuật:
  - Chuyển từ Model Open Source sang API OCR chuyên dụng  
  - Ưu tiên tính ổn định cho MVP  
- Xây dựng cơ chế:
  - Phân loại chứng từ (Classification) trước khi trích xuất  
  → Tăng độ chính xác Data Input  

**Phát triển Core Logic:**
- Hoàn thiện:
  - Tax Logic Tool  
  - Hệ thống Rule-base cho các trường hợp thuế hộ kinh doanh trên Shopee:
    - Phí sàn  
    - Hoàn hàng  
    - Khấu trừ tại nguồn  

**Chuẩn bị Demo Final:**
- Hoàn thiện:
  - Slide tóm tắt kiến trúc  
  - Kịch bản Live Demo  
- Trình bày tính năng:
  - *Real-time Compliance*  

---

### Kế hoạch tuần tới

- Mở rộng Scope dựa trên:
  - Nhận xét của Mentor  
  - Idea của team  
- Chuẩn hóa:
  - Tập dữ liệu pháp lý (Markdown)  
  → Phục vụ hệ thống RAG trích dẫn bằng chứng  

---

### Khó khăn hiện tại

**Hạ tầng API quốc tế:**
- Việc đăng ký thẻ thanh toán quốc tế để duy trì API Key (OCR/LLM) đôi khi bị gián đoạn  

**Độ phức tạp nghiệp vụ:**
- Quy tắc thuế TMĐT:
  - Thay đổi liên tục  
  - Có nhiều nhánh phức tạp (miễn giảm, truy thu)  
- Yêu cầu:
  - Rule-base phải cập nhật liên tục  
  - Kiểm thử cực kỳ chặt chẽ  

**Tối ưu hóa trải nghiệm:**
- Xử lý Loading state khi Agent chạy nhiều tác vụ:
  - OCR + Cross-check + RAG  
- Cần tinh chỉnh để:
  - Tránh cảm giác chậm cho người dùng  

### AI tool đã dùng

| Tool  | Dùng để làm gì | Kết quả |
|-------|---------------|--------|
| Cusor | Review các hàm tính toán thuế phức tạp | Xây dựng tool tính thuế |
| Cusor | Phát triển nhanh các Component UI Dashboard và xử lý Data Mapping cho API | Tiết kiệm 50% thời gian code giao diện, giúp chuyển đổi từ Mock data sang Real data nhanh chóng |





### Đã làm
-

### Khó nhất tuần này
-

### AI tool đã dùng
| Tool | Dùng để làm gì | Kết quả |
|---|---|---|
| Claude Code | | |

### Học được
-

### Nếu làm lại, sẽ làm khác
-

### Kế hoạch tuần tới
-
```

---

## Ví dụ

### Tuần 1 — 31/03/2026

**Thành viên:** Nguyễn Văn A, Trần Thị B, Lê Văn C

#### Đã làm
- Setup project TypeScript + cấu hình `.env`
- Xây dựng agent loop cơ bản: nhận input → gọi Claude API → in output
- Thêm tool `search_web` đầu tiên (dùng Brave Search API)
- Viết README cho repo nhóm

#### Khó nhất tuần này
- Tool call response của Claude trả về sai format — mất 2 tiếng debug mới phát hiện ra thiếu `"type": "tool_result"` trong message history.
- Lần đầu dùng TypeScript nên type error khá nhiều, phải học cách dùng `as` và generic.

#### AI tool đã dùng
| Tool | Dùng để làm gì | Kết quả |
|---|---|---|
| Claude Code | Giải thích Anthropic tool use API, debug message format | Giải quyết được bug trong 15 phút |
| Cursor | Autocomplete TypeScript types | Tiết kiệm khoảng 30% thời gian gõ |

#### Học được
- Tool use trong Claude hoạt động theo vòng lặp: model gọi tool → app trả kết quả → model tiếp tục. Cần giữ đúng message history.
- `zod` rất hữu ích để validate tool input schema.
- Nên đặt timeout cho API call ngay từ đầu, không để sau mới thêm.

#### Nếu làm lại, sẽ làm khác
- Setup TypeScript strict mode ngay từ đầu thay vì thêm sau (refactor mệt hơn).
- Viết unit test cho `parseToolCall()` trước khi tích hợp vào agent loop.

#### Kế hoạch tuần tới
- Thêm tool `read_file` và `write_file`
- Implement memory: lưu conversation history vào file JSON
- Thử chạy agent giải 1 bài tập thực tế

---

### Tuần 2 — 07/04/2026

**Thành viên:** Nguyễn Văn A, Trần Thị B, Lê Văn C

#### Đã làm
- Thêm tool `read_file`, `write_file`, `list_dir`
- Agent có thể tự đọc file trong repo và đề xuất refactor
- Implement conversation memory: lưu 20 message gần nhất
- Thử nghiệm: cho agent tự fix 3 bug đơn giản → thành công 2/3

#### Khó nhất tuần này
- Memory bị lỗi khi conversation quá dài (vượt context window). Phải implement sliding window: chỉ giữ system prompt + 20 message gần nhất.
- Agent đôi khi loop vô hạn khi tool trả lỗi — chưa có stop condition tốt.

#### AI tool đã dùng
| Tool | Dùng để làm gì | Kết quả |
|---|---|---|
| Claude Code | Thiết kế sliding window memory, review code agent loop | Phát hiện thêm edge case khi tool throw exception |
| Gemini CLI | So sánh approach lưu memory: file JSON vs SQLite | Tư vấn dùng JSON cho prototype, SQLite khi cần query |

#### Học được
- Context window là resource có hạn — cần thiết kế memory strategy từ sớm.
- Stop condition quan trọng không kém gì agent logic: `max_iterations`, `no_new_tool_calls`, `explicit_done`.
- AI agent review code của mình rất có ích: Claude Code tìm ra 2 potential null pointer mà mình bỏ sót.

#### Nếu làm lại, sẽ làm khác
- Viết interface `Memory` trước, rồi implement sau — thay vì hard-code array từ đầu.
- Log tất cả tool call ra file ngay từ đầu để debug dễ hơn.

#### Kế hoạch tuần tới
- Fix vòng lặp vô hạn: thêm `max_iterations = 10`
- Thêm tool `run_tests` để agent tự kiểm tra code sau khi sửa
- Demo cho instructor cuối tuần
