import { useEffect, useState } from "react";
import AppShell from "../components/AppShell";
import Topbar from "../components/Topbar";
import Button from "../components/Button";
import { formatCurrency, parseVnd } from "../features/formatters";

export default function Frame07Correction({
  onNavigate,
  ocrValue,
  formValue,
  issueDate,
  onFormChange,
  onIssueDateChange,
  onRecalculate,
}) {
  const [localValue, setLocalValue] = useState(formValue || "0");
  const [localIssueDate, setLocalIssueDate] = useState(issueDate || "");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setLocalValue(formValue || "0");
  }, [formValue]);

  useEffect(() => {
    setLocalIssueDate(issueDate || "");
  }, [issueDate]);

  const numericOcr = parseVnd(ocrValue || "0");
  const numericNew = parseInt(String(localValue || "0").replace(/\D/g, ""), 10) || 0;
  const delta = numericNew - numericOcr;
  const hasChange = numericNew !== numericOcr;

  const handleRecalculate = async () => {
    setIsSubmitting(true);
    onFormChange?.(localValue);
    onIssueDateChange?.(localIssueDate);
    await onRecalculate?.();
    setIsSubmitting(false);
  };

  return (
    <AppShell activeMenu="Correction" onNavigate={onNavigate}>
      <Topbar
        crumbs="Trang chủ / Sửa dữ liệu"
        actions={[
          { label: "Dashboard", variant: "secondary", onClick: () => onNavigate?.("Dashboard") },
          { label: isSubmitting ? "Đang tính lại..." : "Tính lại", variant: "primary", onClick: handleRecalculate, disabled: isSubmitting },
        ]}
      />

      <section className="rounded-2xl bg-gradient-to-br from-blue-50 via-white to-white p-6" style={{ border: "1px solid rgba(147,197,253,0.55)" }}>
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <span className="inline-flex rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
              Cần xác nhận
            </span>
            <h3 className="mt-4 font-heading text-2xl font-bold tracking-tight text-slate-950">Sửa dữ liệu</h3>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
              Cập nhật giá trị OCR hoặc ngày chứng từ, sau đó tính lại để dashboard và cảnh báo phản ánh dữ liệu mới.
            </p>
          </div>
          <Button variant="outline" onClick={() => onNavigate?.("Dashboard")}>
            Quay về dashboard
          </Button>
        </div>
      </section>

      <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          <div className="rounded-2xl bg-white" style={{ border: "1px solid rgba(148,163,184,0.22)" }}>
            <div className="border-b border-slate-200 px-5 py-4">
              <p className="text-sm font-semibold text-slate-900">Thông tin cần sửa</p>
            </div>
            <div className="grid gap-4 p-5 md:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-xs font-medium text-slate-500">Tổng tiền hóa đơn (VND)</span>
                <input
                  type="number"
                  value={localValue}
                  onChange={(event) => setLocalValue(event.target.value)}
                  placeholder="Nhập số tiền mới..."
                  className="input-premium"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-medium text-slate-500">Ngày chứng từ</span>
                <input
                  type="date"
                  value={localIssueDate}
                  onChange={(event) => setLocalIssueDate(event.target.value)}
                  className="input-premium"
                />
              </label>
            </div>
          </div>

          <div className="rounded-2xl bg-white" style={{ border: "1px solid rgba(148,163,184,0.22)" }}>
            <div className="border-b border-slate-200 px-5 py-4">
              <p className="text-sm font-semibold text-slate-900">Xem trước tác động</p>
            </div>
            <div className="grid gap-3 p-5 md:grid-cols-3">
              {[
                { label: "Giá trị OCR hiện tại", value: formatCurrency(numericOcr), tone: "text-slate-900 bg-slate-50" },
                { label: "Giá trị mới", value: formatCurrency(numericNew), tone: "text-blue-700 bg-blue-50" },
                { label: "Chênh lệch", value: `${delta > 0 ? "+" : ""}${formatCurrency(delta)}`, tone: delta >= 0 ? "text-emerald-700 bg-emerald-50" : "text-red-700 bg-red-50" },
              ].map((item) => (
                <div key={item.label} className="rounded-2xl border border-slate-200 bg-white p-4">
                  <p className="text-xs text-slate-500">{item.label}</p>
                  <p className={`mt-3 rounded-xl px-3 py-2 font-heading text-lg font-bold ${item.tone}`}>
                    {item.value}
                  </p>
                </div>
              ))}
            </div>
            <div className="px-5 pb-5">
              <div className={`rounded-2xl p-4 ${hasChange ? "border border-blue-100 bg-blue-50" : "border border-slate-200 bg-slate-50"}`}>
                <p className={`text-sm font-semibold ${hasChange ? "text-blue-800" : "text-slate-700"}`}>
                  {hasChange ? "Dữ liệu đã thay đổi" : "Chưa có thay đổi"}
                </p>
                <p className="mt-1 text-sm leading-6 text-slate-600">
                  {hasChange
                    ? "Sau khi tính lại, hệ thống sẽ cập nhật doanh thu, thuế phải nộp và danh sách cảnh báo."
                    : "Nhập giá trị mới để xem tác động trước khi lưu."}
                </p>
              </div>
            </div>
          </div>
        </div>

        <aside className="rounded-2xl bg-white p-5" style={{ border: "1px solid rgba(148,163,184,0.22)" }}>
          <p className="text-sm font-semibold text-slate-900">Quy trình</p>
          <div className="mt-4 space-y-3">
            {[
              { step: "1", title: "Kiểm tra OCR", text: "Đối chiếu tổng tiền và ngày chứng từ." },
              { step: "2", title: "Nhập giá trị đúng", text: "Chỉnh số tiền hoặc ngày nếu OCR sai." },
              { step: "3", title: "Tính lại", text: "Cập nhật dashboard và cảnh báo." },
            ].map((item) => (
              <div key={item.step} className="flex gap-3 rounded-xl bg-slate-50 p-3">
                <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                  {item.step}
                </span>
                <div>
                  <p className="text-xs font-semibold text-slate-900">{item.title}</p>
                  <p className="mt-1 text-xs leading-5 text-slate-500">{item.text}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-5 flex flex-col gap-2">
            <Button onClick={handleRecalculate} disabled={isSubmitting}>
              {isSubmitting ? "Đang tính lại..." : "Tính lại"}
            </Button>
            <Button variant="secondary" onClick={() => onNavigate?.("Dashboard")}>
              Hủy
            </Button>
          </div>
        </aside>
      </div>
    </AppShell>
  );
}
