export const uploadMock = {
  csvFileName: "shopee_settlement_2026_04.csv",
  invoiceFileName: "hoa_don_001.jpg",
  canProcess: true
};

export const processMock = {
  dashboard: {
    totalRevenue: 136800000,
    estimatedTax: 2052000,
    alertsCount: 2
  },
  taxResult: {
    annualizedRevenue: 1641600000,
    legalBasis: [
      "ND68/2026 Điều 3 - ngưỡng miễn thuế 500 triệu VND",
      "ND117/2025 - tỷ lệ thuế GTGT/TNCN cho nhóm goods",
      "SCAI_INDUSTRY_MAP - goods => GTGT 1%, TNCN 0.5%"
    ]
  },
  alerts: [
    {
      type: "DATA_DISCREPANCY",
      severity: "high",
      message: "Số tiền trên hóa đơn và dữ liệu CSV đang lệch 6.200.000 VND. Vui lòng kiểm tra trước khi chốt.",
      actionLabel: "Xem giải thích"
    },
    {
      type: "THRESHOLD_500M_EXCEEDED",
      severity: "medium",
      message: "Doanh thu quy đổi năm 1.641.600.000 VND đã vượt ngưỡng 500.000.000 VND.",
      actionLabel: "Sửa dữ liệu"
    }
  ],
  confirmation: {
    message: "VLM cần xác nhận trường tổng tiền. Vui lòng kiểm tra trước khi chốt."
  },
  vlmResult: {
    totalAmount: 18800000,
    quality: "review"
  },
  editableFields: [
    {
      field: "vlm_result.extracted_fields.total_amount.value",
      label: "Tổng tiền hóa đơn",
      currentValue: 18800000,
      inputType: "currency",
      source: "vlm"
    }
  ],
  activityLog: [
    {
      type: "UPLOAD_PROCESSED",
      message: "Đã VLM và tính thuế xong cho bộ dữ liệu demo.",
      createdAt: "2026-04-13T16:00:00+07:00"
    }
  ],
  frameModes: [
    { id: 1, label: "Frame 01", title: "Upload Default", view: "Upload" },
    { id: 2, label: "Frame 02", title: "Upload Selected", view: "Upload" },
    { id: 3, label: "Frame 03", title: "Processing / OCR Review", view: "Process" },
    { id: 4, label: "Frame 04", title: "Dashboard Clean", view: "Dashboard" },
    { id: 5, label: "Frame 05", title: "Dashboard Warning", view: "Dashboard" },
    { id: 6, label: "Frame 06", title: "Explain Tax Modal", view: "Explain" },
    { id: 7, label: "Frame 07", title: "Correction Drawer", view: "Correction" },
    { id: 8, label: "Frame 08", title: "Recalculated Success", view: "Recalculate" },
    { id: 9, label: "Frame 09", title: "Error States", view: "Dashboard" }
  ]
};

export const frameToPanelNote = {
  1: "Mặc định chờ upload CSV + ảnh hóa đơn.",
  2: "Đã chọn file, sẵn sàng process OCR + parse CSV.",
  3: "Đang đối soát CSV và VLM extraction.",
  4: "Dashboard bình thường, chưa mở explain/correction.",
  5: "Dashboard có cảnh báo nghiệp vụ đang kích hoạt.",
  6: "Modal Explain Tax cần hiển thị legal basis.",
  7: "Drawer correction mở bên phải để sửa field.",
  8: "Sau recalculate, KPI và alert được cập nhật.",
  9: "Mô phỏng các trạng thái lỗi upload/OCR/correction."
};
