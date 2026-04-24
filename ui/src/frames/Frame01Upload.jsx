import AppShell from "../components/AppShell";
import Topbar from "../components/Topbar";
import Button from "../components/Button";

/**
 * Frame 01 – Upload Default
 * Initial state: empty drop zone + file requirements + recent uploads
 */
export default function Frame01Upload({ onNavigate }) {
  return (
    <AppShell
      activeMenu="Upload"
      onNavigate={onNavigate}
      footerNote="Gợi ý: màn này chỉ cần upload CSV settlement và ảnh hóa đơn."
    >
      {/* Topbar */}
      <Topbar
        crumbs="Home / Upload / Tax MVP"
        actions={[
          { label: "Tải mẫu CSV", variant: "secondary" },
          { label: "Xử lý", variant: "primary", onClick: () => onNavigate?.("Process") },
        ]}
      />

      {/* Page header */}
      <div className="flex items-end justify-between gap-4">
        <div>
          <h3 className="font-heading text-2xl font-bold text-white tracking-tight">Tải dữ liệu lên</h3>
          <p className="mt-1.5 text-sm text-white/45">Tải file CSV settlement và ảnh / PDF chứng từ để hệ thống xử lý.</p>
        </div>
        <div className="flex-shrink-0 flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-white/30" />
          <span className="text-xs text-white/50">Ready to upload</span>
        </div>
      </div>

      {/* Content grid */}
      <div className="grid flex-1 gap-4 lg:grid-cols-2">
        {/* Upload zone */}
        <div
          className="group relative flex min-h-72 flex-col items-center justify-center gap-5 rounded-2xl border-2 border-dashed p-8 text-center transition-all duration-300 cursor-pointer"
          style={{ borderColor: "rgba(255,255,255,0.12)" }}
          onMouseEnter={(e) => (e.currentTarget.style.borderColor = "rgba(99,102,241,0.5)")}
          onMouseLeave={(e) => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.12)")}
        >
          <div
            className="flex h-16 w-16 items-center justify-center rounded-2xl transition-all duration-300"
            style={{ border: "1px solid rgba(99,102,241,0.3)", background: "rgba(99,102,241,0.1)" }}
          >
            <svg className="h-7 w-7 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
            </svg>
          </div>
          <div>
            <h4 className="font-heading text-lg font-semibold text-white">Kéo thả file vào đây</h4>
            <p className="mt-1.5 text-sm text-white/40 leading-relaxed">
              Hỗ trợ CSV, JPG, PNG, PDF.<br />Có thể chọn nhiều ảnh hoặc PDF chứng từ.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 justify-center">
            <Button size="sm">Chọn CSV</Button>
            <Button size="sm" variant="secondary">Chọn ảnh / PDF</Button>
          </div>
        </div>

        {/* Side info */}
        <div className="flex flex-col gap-4">
          {/* File requirements */}
          <div className="rounded-2xl" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
            <div className="border-b border-white/5 px-4 py-3">
              <p className="text-sm font-semibold text-white">File Requirement</p>
            </div>
            <div className="p-4">
              <div className="flex flex-wrap gap-2">
                {["1 file CSV", "1 hoặc nhiều ảnh", "Ngày đúng kỳ", "Dung lượng hợp lệ"].map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full px-3 py-1 text-xs text-white/60"
                    style={{ border: "1px solid rgba(255,255,255,0.1)", background: "rgba(255,255,255,0.04)" }}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Recent uploads */}
          <div className="rounded-2xl" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
            <div className="border-b border-white/5 px-4 py-3">
              <p className="text-sm font-semibold text-white">Recent Uploads</p>
            </div>
            <div className="p-4 space-y-2">
              {[
                { name: "Settlement April 2026", status: "Processed", color: "text-emerald-400 bg-emerald-400/10" },
                { name: "Invoice batch", status: "Draft", color: "text-amber-400 bg-amber-400/10" },
              ].map((f) => (
                <div
                  key={f.name}
                  className="flex items-center justify-between rounded-xl px-3 py-2.5"
                  style={{ background: "rgba(255,255,255,0.03)" }}
                >
                  <p className="text-xs text-white/60">{f.name}</p>
                  <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${f.color}`}>
                    {f.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
