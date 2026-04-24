import { formatCurrency } from "@/lib/format";

export default function TaxSummaryCard({
  vatAmount,
  citAmount,
  taxableIncome,
  totalRevenue,
  totalExpenses,
}: {
  vatAmount: number;
  citAmount: number;
  taxableIncome: number;
  totalRevenue: number;
  totalExpenses: number;
}) {
  const total = vatAmount + citAmount;

  const revenueWidth = Math.min(
    100,
    totalRevenue > 0 ? 100 : 0
  );
  const vatWidth = total > 0 ? Math.max(12, (vatAmount / total) * 100) : 0;
  const citWidth = total > 0 ? Math.max(12, (citAmount / total) * 100) : 0;

  return (
    <div className="flex flex-col rounded-2xl border border-[color:var(--outline)] bg-[linear-gradient(180deg,#fffaf4_0%,#fff2e8_100%)] p-8">
      <h3 className="mb-6 text-xl font-bold text-stone-900">Tax Breakdown</h3>

      <div className="space-y-6">
        <ProgressRow
          label="VAT"
          value={formatCurrency(vatAmount)}
          width={`${vatWidth}%`}
          barClass="bg-[color:var(--primary)]"
        />

        <ProgressRow
          label="Corporate Tax"
          value={formatCurrency(citAmount)}
          width={`${citWidth}%`}
          barClass="bg-orange-300"
        />

        <ProgressRow
          label="Taxable Income"
          value={formatCurrency(taxableIncome)}
          width={`${Math.max(10, Math.min(100, revenueWidth))}%`}
          barClass="bg-orange-200"
        />
      </div>

      <div className="mt-8 space-y-3 rounded-2xl bg-white p-4">
        <InfoRow label="Revenue" value={formatCurrency(totalRevenue)} />
        <InfoRow label="Expenses" value={formatCurrency(totalExpenses)} />
        <InfoRow label="Total Tax Due" value={formatCurrency(total)} strong />
      </div>

      <div className="mt-auto pt-8">
        <div className="flex items-center justify-between rounded-2xl bg-[linear-gradient(135deg,#f08a4b,#f3a35c)] p-4 text-white">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] opacity-70">
              Next Action
            </p>
            <p className="font-bold">Review filing and confirm</p>
          </div>
          <span className="text-sm font-semibold">→</span>
        </div>
      </div>
    </div>
  );
}

function ProgressRow({
  label,
  value,
  width,
  barClass,
}: {
  label: string;
  value: string;
  width: string;
  barClass: string;
}) {
  return (
    <div className="space-y-2">
      <div className="flex justify-between text-sm font-bold">
        <span className="text-stone-800">{label}</span>
        <span className="text-[color:var(--primary-deep)]">{value}</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-stone-200">
        <div className={`h-full ${barClass}`} style={{ width }} />
      </div>
    </div>
  );
}

function InfoRow({
  label,
  value,
  strong,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-stone-500">{label}</span>
      <span className={strong ? "font-bold text-stone-900" : "font-semibold text-stone-800"}>
        {value}
      </span>
    </div>
  );
}
