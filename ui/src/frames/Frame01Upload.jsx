import { useRef } from "react";
import AppShell from "../components/AppShell";
import Topbar from "../components/Topbar";
import Button from "../components/Button";

export default function Frame01Upload({
  selectedFiles = [],
  onSelectFiles,
  onStartProcessing,
  onRemoveFile,
  loading,
  error,
}) {
  const csvInputRef = useRef(null);
  const documentInputRef = useRef(null);
  const hasFiles = selectedFiles.length > 0;
  const csvCount = selectedFiles.filter((item) => item.type === "CSV").length;
  const documentCount = selectedFiles.length - csvCount;

  const handleFileChange = (event) => {
    onSelectFiles?.(event.target.files || []);
    event.target.value = "";
  };

  return (
    <AppShell
      activeMenu="Upload"
      footerNote="Gợi ý: có thể chọn nhiều file qua nhiều lần upload, hệ thống sẽ giữ lại danh sách cũ."
    >
      <Topbar
        crumbs="Trang chủ / Upload / Tax MVP"
        actions={[
          { label: "Tải mẫu CSV", variant: "secondary" },
          {
            label: loading ? "Đang xử lý..." : "Xử lý",
            variant: "primary",
            onClick: onStartProcessing,
          },
        ]}
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h3 className="font-heading text-2xl font-bold tracking-tight text-slate-900">Tải dữ liệu lên</h3>
          <p className="mt-1.5 text-sm text-slate-500">
            Chọn CSV settlement hoặc ảnh/PDF chứng từ. Mỗi lần bấm upload có thể chọn nhiều file.
          </p>
        </div>
        <div className="flex-shrink-0 flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3 py-1.5">
          <span className={`h-1.5 w-1.5 rounded-full ${hasFiles ? "bg-emerald-500" : "bg-slate-300"}`} />
          <span className="text-xs font-medium text-slate-600">{hasFiles ? `${selectedFiles.length} file đã chọn` : "Sẵn sàng upload"}</span>
        </div>
      </div>

      <div className="grid flex-1 gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border-2 border-dashed border-blue-200 bg-blue-50/60 p-8 text-center transition-all duration-300 hover:border-blue-300 hover:bg-blue-50">
          <input
            ref={csvInputRef}
            type="file"
            accept=".csv,text/csv"
            multiple
            className="hidden"
            onChange={handleFileChange}
          />
          <input
            ref={documentInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.webp,.bmp,.tif,.tiff,.pdf"
            multiple
            className="hidden"
            onChange={handleFileChange}
          />

          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-blue-100 bg-white text-blue-600 shadow-sm">
            <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
            </svg>
          </div>

          <h4 className="mt-5 font-heading text-lg font-semibold text-slate-900">Chọn file để upload</h4>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
            Hệ thống chỉ nhận CSV, ảnh hóa đơn hoặc pdf chứng từ nha!
          </p>

          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Button size="sm" onClick={() => csvInputRef.current?.click()}>
              Chọn CSV
            </Button>
            <Button size="sm" variant="secondary" onClick={() => documentInputRef.current?.click()}>
              Chọn ảnh / PDF
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <div className="rounded-2xl bg-white" style={{ border: "1px solid rgba(148,163,184,0.22)" }}>
            <div className="border-b border-slate-200 px-4 py-3">
              <p className="text-sm font-semibold text-slate-900">Yêu cầu file</p>
            </div>
            <div className="p-4">
              <div className="flex flex-wrap gap-2">
                {["CSV: .csv", "Chứng từ: ảnh/PDF", "Cho phép chọn nhiều file", "Không thêm file trùng"].map((tag) => (
                  <span key={tag} className="rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-xs text-blue-700">
                    {tag}
                  </span>
                ))}
              </div>
              <div className="mt-4 space-y-2 text-xs text-slate-500">
                <p>CSV: {csvCount} file</p>
                <p>Chứng từ: {documentCount} file</p>
              </div>
              {error && <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">{error}</p>}
            </div>
          </div>

          <div className="rounded-2xl bg-white" style={{ border: "1px solid rgba(148,163,184,0.22)" }}>
            <div className="border-b border-slate-200 px-4 py-3">
              <p className="text-sm font-semibold text-slate-900">Thao tác nhanh</p>
            </div>
            <div className="p-4">
              <Button className="w-full" disabled={!hasFiles || loading} onClick={onStartProcessing}>
                {loading ? "Đang xử lý..." : "Bắt đầu xử lý"}
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-2xl bg-white" style={{ border: "1px solid rgba(148,163,184,0.22)" }}>
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <p className="text-sm font-semibold text-slate-900">File đã chọn</p>
          <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700">
            {selectedFiles.length} file
          </span>
        </div>
        <div className="p-5">
          {selectedFiles.length > 0 ? (
            <>
              <table className="table-premium w-full">
                <thead>
                  <tr>
                    <th>Tên file</th>
                    <th>Trạng thái</th>
                    <th>Loại</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedFiles.map((file) => (
                    <tr key={file.clientId || file.name}>
                      <td>
                        <div>
                          <p className="font-mono text-xs text-slate-800">{file.name}</p>
                          {file.jobId && <p className="mt-1 text-[10px] text-slate-400">Job: {file.jobId}</p>}
                          {file.error && <p className="mt-1 text-[10px] text-red-600">{file.error}</p>}
                        </div>
                      </td>
                      <td>
                        <span
                          className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                            file.status === "done"
                              ? "bg-emerald-50 text-emerald-700"
                              : file.status === "processing"
                              ? "bg-blue-50 text-blue-700"
                              : file.status === "error"
                              ? "bg-red-50 text-red-700"
                              : "bg-slate-50 text-slate-600"
                          }`}
                        >
                          {file.statusLabel || "Chờ xử lý"}
                        </span>
                      </td>
                      <td>
                        <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs text-slate-600">
                          {file.type}
                        </span>
                      </td>
                      <td>
                        <Button
                          size="sm"
                          variant="danger"
                          disabled={file.status === "processing"}
                          onClick={() => onRemoveFile?.(file.clientId)}
                        >
                          Xóa
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-4 border-t border-slate-200 pt-3 text-xs text-slate-500">
                Tóm tắt: {csvCount} CSV, {documentCount} chứng từ.
              </p>
            </>
          ) : (
            <p className="text-sm text-slate-500">Chưa có file nào được chọn.</p>
          )}
        </div>
      </div>
    </AppShell>
  );
}
