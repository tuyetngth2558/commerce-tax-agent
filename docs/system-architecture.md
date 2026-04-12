# Kiến trúc hệ thống – AI Agent SCAI

## Thiết kế luồng dữ liệu (Data Flow)

Hệ thống SCAI được thiết kế theo luồng xử lý end-to-end, với **AI Agent Layer** đóng vai trò Orchestrator trung tâm:

1. **Tiếp nhận (Input Stage)**  
 Người dùng qua Frontend (Next.js) tải lên file CSV doanh thu (settlement) và tập ảnh hóa đơn.

2. **Xử lý (Processing Stage)**  
   Backend (FastAPI) nhận yêu cầu và phân luồng:  
   - CSV → Parse thành JSON chuẩn.  
   - Ảnh hóa đơn → OCR Agent trích xuất thông tin chính (số tiền, ngày tháng, mã số thuế…).

3. **Suy luận & Tính toán (Reasoning & Calculation Stage)**  
   - Tax Calculator (rule-based) tính thuế theo quy tắc đã định.  
   - Alert Engine kiểm tra các điều kiện cảnh báo:  
     - Lệch dữ liệu giữa OCR và CSV (> 5 triệu).  
     - Doanh thu chạm ngưỡng thuế (cảnh báo vàng).  
   - Legal RAG Agent hỗ trợ giải thích khi cần.

4. **Phản hồi (Feedback Stage)**  
   Dashboard hiển thị kết quả tổng quan.  
   Người dùng click vào mục thuế → AI Agent gọi RAG để trả về **Explain Tax** (giải thích chi tiết kèm căn cứ pháp luật).

5. **Cập nhật (Update Stage)**  
   Người dùng sửa revenue hoặc invoice → Correction Flow ghi log và gọi lại toàn bộ Tax Calculation.

## Sơ đồ kiến trúc kỹ thuật (Mermaid)

```mermaid
flowchart TB
    subgraph User Layer
        U[Chủ hộ kinh doanh]
    end

    subgraph Frontend
        UI[Next.js Dashboard]
    end

    subgraph Backend [FastAPI]
        API[REST API]
        Parser[CSV Parser]
        Correction[Correction Handler]
    end

    subgraph AI Agent Layer [LangGraph Orchestrator]
        OCR[OCR Agent]
        TaxCalc[Tax Calculator]
        AlertEngine[Alert Engine]
        RAG[RAG Legal Agent]
    end

    subgraph Data Layer
        LegalDocs[(Vector DB - Luật thuế)]
        Postgres[(PostgreSQL - Logs & Data)]
    end

    U -->|Upload CSV + Ảnh hóa đơn| UI
    UI -->|API Call| API
    API --> Parser
    API --> OCR
    Parser --> TaxCalc
    OCR --> TaxCalc
    TaxCalc --> AlertEngine
    AlertEngine --> UI[Dashboard]
    UI -->|Click Explain Tax| API
    API --> RAG
    RAG --> LegalDocs
    RAG --> UI
    UI -->|Sửa dữ liệu| API
    API --> Correction
    Correction --> TaxCalc
    Correction --> Postgres

*Alert Logic

Hệ thống có hai loại cảnh báo chính, được thực hiện bởi *Alert Engine*:

1. Cảnh báo ngưỡng thuế (Cảnh báo vàng) 
   Khi doanh thu còn ≤ 50 triệu nữa sẽ chạm ngưỡng 500 triệu → hiển thị cảnh báo:  
   “Còn X triệu nữa là sang nhóm thuế cao hơn.”

2. Cảnh báo lệch dữ liệu 
   Khi `|Amount_OCR - Amount_CSV| > 5 triệu` → hiển thị cảnh báo đỏ:  
   “Lệch dữ liệu > 5 triệu. Cần kiểm tra chứng từ chuyển khoản.”

Sau khi tính thuế, Alert Engine trả về danh sách cảnh báo. Dashboard sẽ hiển thị banner/icon cảnh báo tương ứng. Người dùng click vào alert hoặc số thuế sẽ chuyển sang Explain Tax.