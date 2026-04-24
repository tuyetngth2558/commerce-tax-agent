import Topbar from "../components/Topbar";
import Button from "../components/Button";

/**
 * Frame 09 – Error States
 * Full-width layout (no sidebar), 3 error cards
 */
export default function Frame09Errors({ onNavigate }) {
  const errors = [
    {
      title: "Upload Error",
      icon: "↑",
      desc: "Không thể đọc file CSV. Người dùng cần tải lại file hợp lệ để tiếp tục.",
      action: "Tải lại file",
      color: "danger",
      accentBg: "rgba(239,68,68,0.08)",
      accentBorder: "rgba(239,68,68,0.2)",
      accentLeft: "#ef4444",
      textColor: "text-red-400",
    },
    {
      title: "VLM Needs Confirmation",
      icon: "👁",
      desc: "VLM cần xác nhận ở trường tổng tiền. Frontend cần gợi ý người dùng kiểm tra dữ liệu.",
      action: "Xác nhận dữ liệu",
      color: "warning",
      accentBg: "rgba(234,179,8,0.08)",
      accentBorder: "rgba(234,179,8,0.2)",
      accentLeft: "#eab308",
      textColor: "text-amber-400",
    },
    {
      title: "Correction Fail",
      icon: "✗",
      desc: "Không thể tính lại do API fail hoặc dữ liệu sửa không hợp lệ.",
      action: "Thử lại",
      color: "danger",
      accentBg: "rgba(239,68,68,0.08)",
      accentBorder: "rgba(239,68,68,0.2)",
      accentLeft: "#ef4444",
      textColor: "text-red-400",
    },
  ];

  return (
    <div
      className="rounded-3xl overflow-hidden"
      style={{ minHeight: "calc(100vh - 140px)", border: "1px solid rgba(255,255,255,0.07)", background: "rgba(255,255,255,0.015)" }}
    >
      <div className="flex flex-col gap-5 p-6">
        <Topbar
          crumbs="Home / Error States"
          actions={[
            { label: "← Dashboard", variant: "secondary", onClick: () => onNavigate?.("Dashboard") },
          ]}
        />

        {/* Header */}
        <div>
          <h3 className="font-heading text-2xl font-bold text-white tracking-tight">Error States</h3>
          <p className="mt-1.5 text-sm text-white/45">
            Three failure states cần có để demo và handle edge cases.
          </p>
        </div>

        {/* 3 Error Cards */}
        <div className="grid gap-5 md:grid-cols-3">
          {errors.map((err) => (
            <div
              key={err.title}
              className="flex flex-col min-h-56 rounded-2xl p-6"
              style={{
                background: err.accentBg,
                border: `1px solid ${err.accentBorder}`,
                borderLeft: `4px solid ${err.accentLeft}`,
              }}
            >
              {/* Icon */}
              <div
                className="flex h-11 w-11 items-center justify-center rounded-xl text-lg mb-4"
                style={{ background: `${err.accentLeft}20`, color: err.accentLeft }}
              >
                {err.icon}
              </div>

              {/* Content */}
              <p className={`font-heading text-lg font-bold mb-2 ${err.textColor}`}>{err.title}</p>
              <p className="text-xs text-white/40 leading-relaxed flex-1">{err.desc}</p>

              {/* CTA */}
              <div className="mt-5">
                <Button
                  size="sm"
                  variant={err.color === "danger" ? "danger" : "secondary"}
                  onClick={() => onNavigate?.("Upload")}
                >
                  {err.action}
                </Button>
              </div>
            </div>
          ))}
        </div>

        {/* Footer note */}
        <p className="text-xs text-white/25 border-t border-white/5 pt-4">
          Frame 09 – Error States: Upload / VLM / Correction failures edge cases
        </p>
      </div>
    </div>
  );
}
