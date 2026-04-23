"use client";

import PageShell from "@/components/layout/PageShell";
import KpiRow from "@/components/dashboard/KpiRow";
import AlertBanner from "@/components/dashboard/AlertBanner";
import TaxSummaryCard from "@/components/dashboard/TaxSummaryCard";
import ActivityList from "@/components/dashboard/ActivityList";
import { loadResult } from "@/lib/session";
import type { ProcessUploadResponse } from "@/types/api";

export default function DashboardPage() {
  const data = loadResult<ProcessUploadResponse>();

  const vat = data?.tax_calculations?.vat?.tax_amount ?? 0;
  const cit = data?.tax_calculations?.corporate_income_tax?.tax_amount ?? 0;
  const totalTax = vat + cit;

  const hasMismatch =
    Math.abs(
      (data?.financial_summary?.total_revenue ?? 0) -
        ((data?.financial_summary?.ocr_detail?.total as number) ?? 0)
    ) > 0;

  return (
    <PageShell
      title="Dashboard"
      subtitle="Financial summary, alerts, and tax overview."
    >
      <KpiRow
        revenue={data?.financial_summary?.total_revenue ?? 0}
        tax={totalTax}
        alerts={hasMismatch ? 1 : 0}
      />

      <AlertBanner
        visible={hasMismatch}
        message="A discrepancy was detected between OCR output and CSV-derived values."
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_0.8fr]">
        <TaxSummaryCard taxes={data?.tax_calculations ?? {}} />
        <ActivityList />
      </div>
    </PageShell>
  );
}