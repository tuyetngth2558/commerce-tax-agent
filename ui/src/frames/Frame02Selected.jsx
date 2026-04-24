import AppShell from "../components/AppShell";
import Topbar from "../components/Topbar";

/**
 * Frame 02 – Upload Selected
 * Files have been selected, showing table before processing
 */
export default function Frame02Selected({ onNavigate }) {
  const files = [
    { name: "settlement_input_demo.csv", status: "Ready", type: "CSV", statusColor: "text-emerald-400 bg-emerald-400/10" },
    { name: "invoice_001.jpg", status: "Ready", type: "IMG", statusColor: "text-emerald-400 bg-emerald-400/10" },
    { name: "invoice_002.png", status: "Pending VLM", type: "IMG", statusColor: "text-amber-400 bg-amber-400/10" },
  ];

  return (
    <AppShell activeMenu="Upload" onNavigate={onNavigate}>
      <Topbar
        crumbs="Home / Upload / Selected"
        actions={[
          { label: "Thêm file", variant: "secondary" },
          { label: "Xử lý", variant: "primary", onClick: () => onNavigate?.("Process") },
        ]}
      />

      {/* Header */}
      <div className="flex items-end justify-between gap-4">
        <div>
          <h3 className="font-heading text-2xl font-bold text-white tracking-tight">Đã chọn file</h3>
          <p className="mt-1.5 text-sm text-white/45">Kiểm tra lại danh sách file trước khi chạy VLM và parse CSV.</p>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-xs text-emerald-400 font-medium">Sẵn sàng xử lý</span>
        </div>
      </div>

      {/* File table */}
      <div className="rounded-2xl overflow-hidden" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
        <div className="border-b border-white/5 px-5 py-3.5">
          <p className="text-sm font-semibold text-white">Selected Files</p>
        </div>
        <div className="p-5">
          <table className="table-premium w-full">
            <thead>
              <tr>
                <th>Tên file</th>
                <th>Trạng thái</th>
                <th>Loại</th>
              </tr>
            </thead>
            <tbody>
              {files.map((f) => (
                <tr key={f.name}>
                  <td className="font-mono text-xs">{f.name}</td>
                  <td>
                    <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${f.statusColor}`}>
                      {f.status}
                    </span>
                  </td>
                  <td>
                    <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-xs text-white/50">
                      {f.type}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-4 text-xs text-white/35 border-t border-white/5 pt-3">
            Summary: 1 CSV, 3 file chứng từ, 1 file chờ VLM.
          </p>
        </div>
      </div>
    </AppShell>
  );
}
