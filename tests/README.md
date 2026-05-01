# Bộ Test Case MVP — SCAI Alert Engine v1

Bộ test case thực cho luồng `upload → process → validate → alert`.  
Mỗi file là **đầu vào + kết quả mong đợi** đầy đủ, không dùng mock giả tạo.

---

## Thứ tự test

| File | case_id | Loại | Rule kích hoạt | Mô tả |
|---|---|---|---|---|
| `tc_happy_full_flow.json` | TC_HAPPY | ✅ Happy | — | Toàn luồng hợp lệ, dưới ngưỡng, không cảnh báo |
| `tc_warn_01_threshold_near_500m.json` | TC_WARN_01 | ⚠️ Warning | RULE_THRESHOLD_NEAR_500M | Doanh thu sắp chạm ngưỡng (400M–499M) → banner vàng |
| `tc_warn_02_threshold_exceeded_500m.json` | TC_WARN_02 | ⚠️ Warning | RULE_THRESHOLD_EXCEEDED_500M | Đã vượt ngưỡng 500M → tính thuế, banner đỏ |
| `tc_warn_03_recon_discrepancy.json` | TC_WARN_03 | ⚠️ Warning | RULE_RECON_DISCREPANCY + RULE_THRESHOLD_EXCEEDED_500M | Lệch CSV vs VLM > 5 triệu, đồng thời vượt ngưỡng |
| `tc_warn_04_vlm_block_poor_quality.json` | TC_WARN_04 | 🚫 Block | RULE_VLM_BLOCK | VLM quality = poor → BLOCK toàn luồng |
| `tc_warn_05_vlm_confirm_fair.json` | TC_WARN_05 | 🔶 Confirm | RULE_VLM_CONFIRM | VLM quality = fair → mở form xác nhận |
| `tc_warn_06_unknown_industry_block.json` | TC_WARN_06 | 🚫 Block | RULE_UNKNOWN_INDUSTRY | Ngành không hợp lệ → BLOCK |
| `tc_warn_07_industry_mismatch_confirm.json` | TC_WARN_07 | 🔶 Confirm | RULE_INDUSTRY_MISMATCH | Ngành khai ≠ category sàn → yêu cầu xác nhận |

---

## Quy ước cấu trúc JSON

```
{
  "case_id"                     → mã định danh duy nhất
  "title"                       → tên ngắn gọn
  "description"                 → mô tả scenario đầy đủ
  "rule_expected_to_trigger"    → list rule_id dự kiến kích hoạt
  "legal_basis"                 → căn cứ pháp lý liên quan
  "input": {
    "seller_id"                 → ID shop
    "period"                    → kỳ kê khai (YYYY-MM)
    "num_months_in_period"      → số tháng trong kỳ (dùng quy đổi năm)
    "industry"                  → nhóm ngành: goods | services | manufacturing | transport
    "csv": { ... }              → dữ liệu từ file settlement sàn TMĐT
    "vlm": { ... }              → kết quả VLM từ ảnh hóa đơn
    "tax_withheld": { ... }     → thuế đã khấu trừ tại nguồn (nếu có)
  }
  "expected": {
    "dashboard"                 → số liệu hiển thị trên dashboard
    "tax_result"                → kết quả tính thuế GTGT + TNCN
    "validation": {
      "risk_level"              → OK | WARNING | BLOCK
      "blocks"                  → list cảnh báo BLOCK (can_proceed = false)
      "warnings"                → list cảnh báo WARNING (can_proceed = true)
      "confirmations"           → list yêu cầu xác nhận từ người dùng
      "can_proceed"             → true | false
    }
    "alerts"                    → list alert hiển thị trên UI (banner)
    "ui"                        → trạng thái UI: banner màu, nút action, form mở
  }
}
```

---

## Công thức tính nhanh

```
net_revenue         = revenue_raw - platform_fees - refunds
annualized_revenue  = net_revenue × (12 / num_months_in_period)

# Nếu annualized_revenue > 500.000.000:
  tax_gtgt = net_revenue × rate_gtgt
  tax_tncn = (annualized_revenue - 500.000.000) × rate_tncn / 12 × num_months_in_period

# Tỷ lệ theo ngành (ND117/2025 Điều 5 Khoản 1):
  goods:          GTGT 1%, TNCN 0.5%
  services:       GTGT 5%, TNCN 2%
  manufacturing:  GTGT 3%, TNCN 1.5%
  transport:      GTGT 3%, TNCN 1.5%
```

---

## Ngưỡng cảnh báo (alert_rules_v1.md)

| Điều kiện | Rule | Mức độ | Output |
|---|---|---|---|
| `400M ≤ annualized < 500M` | RULE_THRESHOLD_NEAR_500M | high | Banner vàng |
| `annualized ≥ 500M` | RULE_THRESHOLD_EXCEEDED_500M | high | Banner đỏ + tính thuế |
| `abs_delta > 5.000.000 OR delta/net > 5%` | RULE_RECON_DISCREPANCY | high | Banner đỏ + nút giải thích |
| `extraction_quality = "poor" AND needs_confirmation = true` | RULE_VLM_BLOCK | high | BLOCK — yêu cầu chụp lại |
| `extraction_quality IN ["review","fair"] AND needs_confirmation = true` | RULE_VLM_CONFIRM | medium | Mở form xác nhận |
| `industry NOT IN {goods, services, manufacturing, transport}` | RULE_UNKNOWN_INDUSTRY | high | BLOCK — chọn lại ngành |
| `platform.category != industry` (conflict) | RULE_INDUSTRY_MISMATCH | medium | Confirm — chọn đúng ngành |

---

## Liên kết tài liệu

- Quy tắc cảnh báo: [`docs/alert_rules_v1.md`](../alert_rules_v1.md)
- Logic thuế: [`docs/tax_logic.md`](../../docs/tax_logic.md)
- Ví dụ response API: [`docs/mocks/process_response_warning.json`](../process_response_warning.json)
