import AppShell from "../components/AppShell";
import Topbar from "../components/Topbar";

export default function Frame02Selected({ onNavigate, csvFile, invoiceFile, onStartProcessing, loading }) {
  const files = [csvFile, invoiceFile].filter(Boolean).map((file) => ({
    name: file.name,
    status: "Ready",
    type: file.name.toLowerCase().endsWith(".csv") ? "CSV" : "DOC",
    statusColor: "text-emerald-400 bg-emerald-400/10",
  }));

  return (
    <AppShell activeMenu="Upload" onNavigate={onNavigate}>
      <Topbar
        crumbs="Home / Upload / Selected"
        actions={[
          { label: "Them file", variant: "secondary", onClick: () => onNavigate?.("Upload") },
          { label: loading ? "Dang xu ly..." : "Xu ly", variant: "primary", onClick: onStartProcessing },
        ]}
      />

      <div className="flex items-end justify-between gap-4">
        <div>
          <h3 className="font-heading text-2xl font-bold text-white tracking-tight">Da chon file</h3>
          <p className="mt-1.5 text-sm text-white/45">Kiem tra lai danh sach file truoc khi chay OCR va parse CSV.</p>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-xs text-emerald-400 font-medium">San sang xu ly</span>
        </div>
      </div>

      <div className="rounded-2xl overflow-hidden" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
        <div className="border-b border-white/5 px-5 py-3.5">
          <p className="text-sm font-semibold text-white">Selected Files</p>
        </div>
        <div className="p-5">
          <table className="table-premium w-full">
            <thead>
              <tr>
                <th>Ten file</th>
                <th>Trang thai</th>
                <th>Loai</th>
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
            Summary: {csvFile ? 1 : 0} CSV, {invoiceFile ? 1 : 0} chung tu.
          </p>
        </div>
      </div>
    </AppShell>
  );
}
