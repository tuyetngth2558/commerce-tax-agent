# Compliance Score Spec v1

Tài liệu này định nghĩa cách tính **Compliance Score** cho SCAI theo thang điểm **0-100**.
Mục tiêu của score là cho người dùng thấy hồ sơ đang ổn hay đang có rủi ro, không phải thay thế logic tax preview hay cảnh báo chi tiết.

---

## 1. Mục tiêu của Compliance Score

Compliance Score là một chỉ số tổng hợp dùng để phản ánh mức độ ổn định và sạch của hồ sơ shop.

Score được dùng để:
- hiển thị trên dashboard
- theo dõi tình trạng hồ sơ theo thời gian
- tạo động lực cho người dùng quay lại cập nhật dữ liệu
- hỗ trợ phân loại trạng thái: OK / WARNING / BLOCK

Score không phải là số thuế phải nộp.
Score cũng không thay thế `alerts_count`, `risk_level`, hoặc `warnings[]`.

---

## 2. Công thức tổng quát

```text
Compliance Score = clamp(0, 100, 100 - Total Penalty)
```

Trong đó:

```text
Total Penalty = DataPenalty + ReconciliationPenalty + ThresholdPenalty + CorrectionPenalty + FreshnessPenalty
```

---

## 3. Các thành phần penalty

### 3.1. DataPenalty

Phạt khi dữ liệu đầu vào chưa đủ sạch hoặc cần xác nhận.

Quy tắc:

```text
DataPenalty =
  15 nếu VLM cần xác nhận field quan trọng
  10 nếu thiếu 1 field bắt buộc
  20 nếu thiếu từ 2 field bắt buộc trở lên
  0 nếu dữ liệu đầy đủ
```

Field bắt buộc nên xét:
- `seller_id`
- `period`
- `industry`
- `revenue_raw`
- `platform_fees`
- `refunds`
- `document_type`
- `total_amount`

Nếu backend đánh giá VLM output là `needs_confirmation = true` hoặc `extraction_quality = review`, nên cộng DataPenalty.

---

### 3.2. ReconciliationPenalty

Phạt theo độ lệch giữa CSV và VLM / chứng từ.

```text
discrepancy_ratio = abs_delta / max(net_revenue, 1)
```

Trong đó:
- `abs_delta` = `abs(CSV matched amount - VLM extracted amount)`
- `net_revenue` = `revenue_raw - platform_fees - refunds`

Quy tắc:

```text
ReconciliationPenalty =
  0  nếu discrepancy_ratio <= 0.01
  10 nếu 0.01 < discrepancy_ratio <= 0.03
  20 nếu 0.03 < discrepancy_ratio <= 0.05
  30 nếu discrepancy_ratio > 0.05
```

Nếu team muốn đơn giản hơn, có thể dùng luôn ngưỡng:
- `<= 1%` = ổn
- `1-3%` = cảnh báo nhẹ
- `3-5%` = cảnh báo vừa
- `> 5%` = cảnh báo nặng

---

### 3.3. ThresholdPenalty

Phạt theo mức độ gần hoặc vượt ngưỡng doanh thu năm.

```text
annualized_revenue = net_revenue * 12 / period_months
```

Quy tắc:

```text
ThresholdPenalty =
  0  nếu annualized_revenue < 400_000_000
  10 nếu 400_000_000 <= annualized_revenue < 500_000_000
  20 nếu annualized_revenue >= 500_000_000
```

Ý nghĩa:
- dưới 400 triệu/năm: còn an toàn
- từ 400 đến dưới 500 triệu/năm: gần ngưỡng, cần theo dõi
- từ 500 triệu/năm trở lên: rủi ro cao hơn

---

### 3.4. CorrectionPenalty

Phạt khi hồ sơ bị sửa nhiều lần.
Sửa nhiều lần cho thấy dữ liệu chưa ổn định.

Quy tắc:

```text
CorrectionPenalty = min(10, 3 * correction_count_last_30d)
```

Ví dụ:
- 0 lần sửa -> 0 điểm phạt
- 1 lần sửa -> 3 điểm phạt
- 2 lần sửa -> 6 điểm phạt
- 3 lần sửa trở lên -> tối đa 10 điểm phạt

---

### 3.5. FreshnessPenalty

Phạt nếu dữ liệu không được cập nhật thường xuyên.

Quy tắc:

```text
FreshnessPenalty =
  0   nếu cập nhật trong 7 ngày gần nhất
  3   nếu quá 7 ngày
  6   nếu quá 14 ngày
  10  nếu quá 30 ngày
```

Hoặc có thể viết gọn:

```text
FreshnessPenalty = min(10, floor(days_since_last_upload / 7) * 3)
```

---

## 4. Công thức hoàn chỉnh

```text
Compliance Score = clamp(
  0,
  100,
  100
  - DataPenalty
  - ReconciliationPenalty
  - ThresholdPenalty
  - CorrectionPenalty
  - FreshnessPenalty
)
```

---

## 5. Mapping score sang trạng thái UI

```text
85 - 100  => GREEN / OK
70 - 84   => YELLOW / WARNING
0 - 69    => RED / BLOCK
```

Gợi ý UI:
- xanh: hồ sơ ổn
- vàng: cần theo dõi
- đỏ: cần xử lý ngay

---

## 6. Ví dụ tính score

### Case 1: Hồ sơ đẹp

Input:
- dữ liệu đầy đủ
- VLM không cần xác nhận
- discrepancy ratio = 0.5%
- annualized revenue = 320M
- correction_count_last_30d = 0
- days_since_last_upload = 3

Tính:
- DataPenalty = 0
- ReconciliationPenalty = 0
- ThresholdPenalty = 0
- CorrectionPenalty = 0
- FreshnessPenalty = 0

Kết quả:

```text
Score = 100
```

---

### Case 2: Hồ sơ trung bình

Input:
- VLM cần xác nhận
- discrepancy ratio = 4%
- annualized revenue = 450M
- correction_count_last_30d = 1
- days_since_last_upload = 10

Tính:
- DataPenalty = 15
- ReconciliationPenalty = 20
- ThresholdPenalty = 10
- CorrectionPenalty = 3
- FreshnessPenalty = 3

Kết quả:

```text
Score = 100 - 15 - 20 - 10 - 3 - 3 = 49
```

Trạng thái UI:
- `49` -> `RED / BLOCK`

---

## 7. Pseudocode

```python
def compliance_score(
    missing_required_fields: int,
    vlm_needs_confirmation: bool,
    discrepancy_ratio: float,
    annualized_revenue: float,
    correction_count_last_30d: int,
    days_since_last_upload: int,
) -> int:
    score = 100

    # Data penalty
    if missing_required_fields >= 2:
        score -= 20
    elif missing_required_fields == 1:
        score -= 10

    if vlm_needs_confirmation:
        score -= 15

    # Reconciliation penalty
    if discrepancy_ratio <= 0.01:
        score -= 0
    elif discrepancy_ratio <= 0.03:
        score -= 10
    elif discrepancy_ratio <= 0.05:
        score -= 20
    else:
        score -= 30

    # Threshold penalty
    if annualized_revenue >= 500_000_000:
        score -= 20
    elif annualized_revenue >= 400_000_000:
        score -= 10

    # Correction penalty
    score -= min(10, 3 * correction_count_last_30d)

    # Freshness penalty
    if days_since_last_upload > 30:
        score -= 10
    elif days_since_last_upload > 14:
        score -= 6
    elif days_since_last_upload > 7:
        score -= 3

    return max(0, min(100, score))
```

---

## 8. Ghi chú triển khai

- Score nên là field riêng, không trộn với `alerts_count`.
- Score nên được tính từ dữ liệu đã chuẩn hóa, không tính trực tiếp từ raw file.
- Score nên đi cùng một mô tả ngắn để user hiểu vì sao điểm tăng hoặc giảm.
- Khi còn thiếu dữ liệu, nên ưu tiên `warning` hơn là ép score xuống quá mạnh.

