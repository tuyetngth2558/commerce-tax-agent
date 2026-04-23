import { formatCurrency } from "@/lib/format";

export default function ReconciliationSummary({
  revenue,
  total,
}: {
  revenue: number;
  total: number;
}) {
  const delta = revenue - total;

  return (
    <div className="app-card p-5">
      <h3 className="mb-4 text-lg font-bold">Reconciliation summary</h3>
      <div className="grid gap-4 md:grid-cols-3">
        <Metric label="Revenue" value={formatCurrency(revenue)} />
        <Metric label="OCR total" value={formatCurrency(total)} />
        <Metric
          label="Delta"
          value={formatCurrency(delta)}
          danger={Math.abs(delta) > 0}
        />
      </div>
    </div>
  );
}

function Metric({
  label,
  value,
  danger,
}: {
  label: string;
  value: string;
  danger?: boolean;
}) {
  return (
    <div className="rounded-xl bg-stone-50 p-4">
      <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-stone-500">
        {label}
      </div>
      <div className={`text-lg font-bold ${danger ? "text-red-700" : ""}`}>
        {value}
      </div>
    </div>
  );
}