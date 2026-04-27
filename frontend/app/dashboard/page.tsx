"use client";

import PageShell from "@/components/layout/PageShell";
import KpiRow from "@/components/dashboard/KpiRow";
import AlertBanner from "@/components/dashboard/AlertBanner";
import TaxSummaryCard from "@/components/dashboard/TaxSummaryCard";
import ActivityList from "@/components/dashboard/ActivityList";
import { loadResult } from "@/lib/session";
import { formatCurrency } from "@/lib/format";
import type { ProcessUploadResponse } from "@/types/api";

export default function DashboardPage() {
  const data = loadResult<ProcessUploadResponse>();

  const revenue = data?.financial_summary?.total_revenue ?? 0;
  const expenses = data?.financial_summary?.total_expenses ?? 0;
  const taxableIncome = data?.financial_summary?.taxable_income ?? 0;

  const vatAmount = data?.tax_calculations?.vat?.tax_amount ?? 0;
  const citAmount = data?.tax_calculations?.corporate_income_tax?.tax_amount ?? 0;
  const totalTax = vatAmount + citAmount;

  const ocrTotal = Number(data?.financial_summary?.ocr_detail?.total ?? 0);
  const delta = revenue - ocrTotal;
  const hasMismatch = ocrTotal > 0 && Math.abs(delta) > 0;

  const alertCount = hasMismatch ? 1 : 0;

  return (
    <PageShell
      title="Architectural Ledger Dashboard"
      subtitle="Fiscal overview, tax summary, and reconciliation alerts."
      actions={
        <button className="app-btn-primary">
          New Filing
        </button>
      }
    >
      <div className="mb-10">
        <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-stone-500">
          Fiscal Overview
        </p>
        <h1 className="text-4xl font-extrabold tracking-tight text-stone-900">
          Scaify Dashboard
        </h1>
      </div>

      <KpiRow
        annualizedRevenue={revenue}
        totalTaxDue={totalTax}
        alertCount={alertCount}
      />

      <div className="mb-10">
        <AlertBanner
          visible={hasMismatch}
          title="Reconciliation mismatch detected"
          message={`OCR total ${formatCurrency(ocrTotal)} differs from revenue ${formatCurrency(
            revenue
          )}. Delta: ${formatCurrency(delta)}.`}
        />
      </div>

      <section className="mb-10 grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-2xl bg-white p-8 shadow-sm">
          <div className="mb-8 flex items-end justify-between">
            <div>
              <h3 className="mb-1 text-xl font-bold text-stone-900">
                Revenue Progress
              </h3>
              <p className="text-sm text-stone-500">
                Summary visualization based on current processed filing.
              </p>
            </div>

            <div className="flex gap-2">
              <button className="rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-stone-500">
                1M
              </button>
              <button className="rounded-full bg-[color:var(--primary)] px-3 py-1 text-xs font-bold text-white shadow-sm">
                Current
              </button>
              <button className="rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-stone-500">
                1Y
              </button>
            </div>
          </div>

          <div className="flex h-64 items-end gap-3 px-2">
            <Bar height="40%" />
            <Bar height="55%" />
            <Bar height="45%" />
            <Bar height="75%" active />
            <Bar height="60%" />
            <Bar height="85%" />
            <Bar height="70%" />
            <Bar height="95%" />
            <Bar height="40%" soft />
          </div>

          <div className="mt-4 grid grid-cols-9 px-2 text-[10px] font-bold tracking-widest text-stone-400">
            <span>JAN</span>
            <span>FEB</span>
            <span>MAR</span>
            <span>APR</span>
            <span>MAY</span>
            <span>JUN</span>
            <span>JUL</span>
            <span>AUG</span>
            <span>SEP</span>
          </div>
        </div>

        <TaxSummaryCard
          vatAmount={vatAmount}
          citAmount={citAmount}
          taxableIncome={taxableIncome}
          totalRevenue={revenue}
          totalExpenses={expenses}
        />
      </section>

      <ActivityList
        items={[
          "Uploaded settlement CSV and invoice image",
          "Processed OCR and extracted invoice fields",
          "Mapped CSV into standard financial categories",
          "Calculated VAT and corporate income tax",
        ]}
      />
    </PageShell>
  );
}

function Bar({
  height,
  active,
  soft,
}: {
  height: string;
  active?: boolean;
  soft?: boolean;
}) {
  const bg = active
    ? "bg-[color:var(--primary)]"
    : soft
    ? "bg-orange-200"
    : "bg-orange-100";

  return <div className={`flex-1 rounded-t-lg ${bg}`} style={{ height }} />;
}
