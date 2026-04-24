import { formatCurrency } from "@/lib/format";

export default function ReconciliationSummary({
  revenue,
  total,
}: {
  revenue: number;
  total: number;
}) {
  const delta = revenue - total;
  const hasMismatch = Math.abs(delta) > 0;

  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm">
      <h3 className="mb-4 text-lg font-bold">Reconciliation Summary</h3>

      <div className="grid gap-4 md:grid-cols-3">
        <Metric label="Revenue (CSV)" value={formatCurrency(revenue)} />
        <Metric label="OCR Total" value={formatCurrency(total)} />
        <Metric
          label="Delta"
          value={formatCurrency(delta)}
          danger={hasMismatch}
        />
      </div>

      {hasMismatch && (
        <div className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          Mismatch detected between OCR and CSV data.
        </div>
      )}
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
      <div className="mb-1 text-xs font-bold uppercase tracking-wide text-stone-500">
        {label}
      </div>
      <div className={`text-lg font-bold ${danger ? "text-red-700" : ""}`}>
        {value}
      </div>
    </div>
  );
}