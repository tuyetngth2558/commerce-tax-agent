import AppShell from "../components/AppShell";
import Topbar from "../components/Topbar";
import Button from "../components/Button";

export default function Frame06Explain({ onNavigate, legalBasis = [], confirmationMessage }) {
  const basis = legalBasis.length > 0 ? legalBasis : [
    "ND68/2026 Điều 3 - ngưỡng miễn thuế 500 triệu đồng",
    "ND117/2025 - tỷ lệ thuế GTGT/TNCN cho nhóm hàng hóa",
    "SCAI_INDUSTRY_MAP - hàng hóa: GTGT 1%, TNCN 0.5%",
  ];

  return (
    <AppShell activeMenu="Explain" onNavigate={onNavigate}>
      <Topbar
        crumbs="Trang chủ / Giải thích luật"
        actions={[
          { label: "Dashboard", variant: "secondary", onClick: () => onNavigate?.("Dashboard") },
          { label: "Sửa dữ liệu", variant: "primary", onClick: () => onNavigate?.("Correction") },
        ]}
      />

      <section className="rounded-2xl bg-gradient-to-br from-blue-50 via-white to-white p-6" style={{ border: "1px solid rgba(147,197,253,0.55)" }}>
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <span className="inline-flex rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
              Scaify AI
            </span>
            <h3 className="mt-4 font-heading text-2xl font-bold tracking-tight text-slate-950">Giải thích luật</h3>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
              Tóm tắt cách hệ thống chọn căn cứ pháp lý, dữ liệu đầu vào và kết luận tính thuế.
            </p>
          </div>
          {/* <Button variant="outline" onClick={() => onNavigate?.("Dashboard")}>
            Quay về dashboard
          </Button> */}
        </div>
      </section>

      <div className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-4">
          <div className="rounded-2xl bg-white p-5" style={{ border: "1px solid rgba(148,163,184,0.22)" }}>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-blue-700">Kết luận</p>
            <p className="mt-3 text-sm leading-7 text-slate-700">
              {confirmationMessage || "Doanh thu quy đổi năm đã vượt ngưỡng nên hệ thống chuyển sang tính thuế theo quy tắc hiện hành."}
            </p>
          </div>

          <div className="rounded-2xl bg-white" style={{ border: "1px solid rgba(148,163,184,0.22)" }}>
            <div className="border-b border-slate-200 px-5 py-4">
              <p className="text-sm font-semibold text-slate-900">Căn cứ pháp lý</p>
            </div>
            <div className="p-5 space-y-3">
              {basis.map((item, index) => (
                <div key={`${item}-${index}`} className="flex gap-4 rounded-2xl bg-slate-50 p-4">
                  <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                    {index + 1}
                  </span>
                  <p className="text-sm leading-6 text-slate-700">{item}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl bg-white p-5" style={{ border: "1px solid rgba(148,163,184,0.22)" }}>
            <p className="text-sm font-semibold text-slate-900">Dữ liệu sử dụng</p>
            <div className="mt-4 grid gap-3">
              {[
                { label: "Doanh thu ròng", value: "Từ CSV settlement" },
                { label: "Doanh thu quy đổi", value: "Quy đổi theo năm" },
                { label: "Ngành nghề", value: "Hàng hóa / dịch vụ" },
                { label: "Khấu trừ", value: "Theo chứng từ OCR" },
              ].map((item) => (
                <div key={item.label} className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <p className="text-xs text-slate-500">{item.label}</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">{item.value}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-blue-100 bg-blue-50 p-5">
            <p className="text-sm font-semibold text-blue-800">Gợi ý tiếp theo</p>
            <p className="mt-2 text-sm leading-6 text-blue-800/75">
              Nếu số tiền OCR chưa đúng, hãy sang màn sửa dữ liệu rồi tính lại để dashboard cập nhật.
            </p>
            <div className="mt-4">
              <Button onClick={() => onNavigate?.("Correction")}>Sửa dữ liệu</Button>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
