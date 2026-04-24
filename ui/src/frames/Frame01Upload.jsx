import { useRef } from "react";
import AppShell from "../components/AppShell";
import Topbar from "../components/Topbar";
import Button from "../components/Button";

export default function Frame01Upload({
  onNavigate,
  csvFile,
  invoiceFile,
  onSelectCsvFile,
  onSelectInvoiceFile,
  onStartProcessing,
  loading,
  error,
}) {
  const csvInputRef = useRef(null);
  const invoiceInputRef = useRef(null);

  return (
    <AppShell
      activeMenu="Upload"
      onNavigate={onNavigate}
      footerNote="Goi y: man nay chi can upload CSV settlement va anh hoa don."
    >
      <Topbar
        crumbs="Home / Upload / Tax MVP"
        actions={[
          { label: "Tai mau CSV", variant: "secondary" },
          {
            label: loading ? "Dang xu ly..." : "Xu ly",
            variant: "primary",
            onClick: onStartProcessing,
          },
        ]}
      />

      <div className="flex items-end justify-between gap-4">
        <div>
          <h3 className="font-heading text-2xl font-bold text-white tracking-tight">Tai du lieu len</h3>
          <p className="mt-1.5 text-sm text-white/45">Tai file CSV settlement va anh / PDF chung tu de he thong xu ly.</p>
        </div>
        <div className="flex-shrink-0 flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5">
          <span className={`h-1.5 w-1.5 rounded-full ${csvFile ? "bg-emerald-400" : "bg-white/30"}`} />
          <span className="text-xs text-white/50">{csvFile ? "San sang xu ly" : "Ready to upload"}</span>
        </div>
      </div>

      <div className="grid flex-1 gap-4 lg:grid-cols-2">
        <div
          className="group relative flex min-h-72 flex-col items-center justify-center gap-5 rounded-2xl border-2 border-dashed p-8 text-center transition-all duration-300 cursor-pointer"
          style={{ borderColor: "rgba(255,255,255,0.12)" }}
          onClick={() => csvInputRef.current?.click()}
        >
          <input
            ref={csvInputRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(event) => onSelectCsvFile?.(event.target.files?.[0] || null)}
          />
          <input
            ref={invoiceInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.webp,.bmp,.tif,.tiff,.pdf"
            className="hidden"
            onChange={(event) => onSelectInvoiceFile?.(event.target.files?.[0] || null)}
          />
          <div
            className="flex h-16 w-16 items-center justify-center rounded-2xl transition-all duration-300"
            style={{ border: "1px solid rgba(99,102,241,0.3)", background: "rgba(99,102,241,0.1)" }}
          >
            <svg className="h-7 w-7 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
            </svg>
          </div>
          <div>
            <h4 className="font-heading text-lg font-semibold text-white">Keo tha file vao day</h4>
            <p className="mt-1.5 text-sm text-white/40 leading-relaxed">
              Ho tro CSV, JPG, PNG, PDF.<br />Hay chon CSV truoc, chung tu la tuy chon.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 justify-center">
            <Button
              size="sm"
              onClick={(event) => {
                event.stopPropagation();
                csvInputRef.current?.click();
              }}
            >
              Chon CSV
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={(event) => {
                event.stopPropagation();
                invoiceInputRef.current?.click();
              }}
            >
              Chon anh / PDF
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <div className="rounded-2xl" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
            <div className="border-b border-white/5 px-4 py-3">
              <p className="text-sm font-semibold text-white">File Requirement</p>
            </div>
            <div className="p-4">
              <div className="flex flex-wrap gap-2">
                {["1 file CSV", "1 anh/PDF", "Ngay dung ky", "Dung luong hop le"].map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full px-3 py-1 text-xs text-white/60"
                    style={{ border: "1px solid rgba(255,255,255,0.1)", background: "rgba(255,255,255,0.04)" }}
                  >
                    {tag}
                  </span>
                ))}
              </div>
              <div className="mt-4 space-y-2 text-xs text-white/45">
                <p>CSV: {csvFile?.name || "Chua chon"}</p>
                <p>Chung tu: {invoiceFile?.name || "Khong co"}</p>
              </div>
              {error && <p className="mt-3 text-xs text-red-400">{error}</p>}
            </div>
          </div>

          <div className="rounded-2xl" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
            <div className="border-b border-white/5 px-4 py-3">
              <p className="text-sm font-semibold text-white">Current Selection</p>
            </div>
            <div className="p-4 space-y-2">
              {[csvFile, invoiceFile].filter(Boolean).map((file) => (
                <div
                  key={file.name}
                  className="flex items-center justify-between rounded-xl px-3 py-2.5"
                  style={{ background: "rgba(255,255,255,0.03)" }}
                >
                  <p className="text-xs text-white/60">{file.name}</p>
                  <span className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold text-emerald-400 bg-emerald-400/10">
                    Ready
                  </span>
                </div>
              ))}
              {!csvFile && !invoiceFile && <p className="text-xs text-white/35">Chua co file nao duoc chon.</p>}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
