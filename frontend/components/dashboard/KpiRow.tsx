import { formatCurrency } from "@/lib/format";

export default function KpiRow({
  annualizedRevenue,
  totalTaxDue,
  alertCount,
}: {
  annualizedRevenue: number;
  totalTaxDue: number;
  alertCount: number;
}) {
  return (
    <section className="mb-10 grid grid-cols-1 gap-6 md:grid-cols-3">
      <KpiCard
        title="Annualized Revenue"
        value={formatCurrency(annualizedRevenue)}
        badge="+ live"
        badgeTone="success"
        accent="bg-emerald-200"
      />

      <KpiCard
        title="Total Tax Due"
        value={formatCurrency(totalTaxDue)}
        badge="Current filing"
        badgeTone="warning"
        accent="bg-amber-200"
      />

      <KpiCard
        title="Alert Count"
        value={String(alertCount).padStart(2, "0")}
        badge={alertCount > 0 ? "Requires action" : "No alerts"}
        badgeTone={alertCount > 0 ? "danger" : "success"}
        accent={alertCount > 0 ? "bg-red-500" : "bg-emerald-400"}
      />
    </section>
  );
}

function KpiCard({
  title,
  value,
  badge,
  badgeTone,
  accent,
}: {
  title: string;
  value: string;
  badge: string;
  badgeTone: "success" | "warning" | "danger";
  accent: string;
}) {
  const badgeClass =
    badgeTone === "success"
      ? "bg-emerald-100 text-emerald-800"
      : badgeTone === "warning"
      ? "bg-amber-100 text-amber-800"
      : "bg-red-100 text-red-700";

  return (
    <div className="relative overflow-hidden rounded-2xl bg-white p-6 shadow-sm">
      <div className={`absolute left-0 top-0 h-full w-1 ${accent}`} />

      <div className="flex items-start justify-between">
        <span className="text-xs font-bold uppercase tracking-[0.18em] text-stone-500">
          {title}
        </span>
      </div>

      <div className="mt-4">
        <h2 className="text-3xl font-extrabold tracking-tight text-stone-900">
          {value}
        </h2>

        <div className="mt-2 flex items-center gap-2">
          <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${badgeClass}`}>
            {badge}
          </span>
        </div>
      </div>
    </div>
  );
}