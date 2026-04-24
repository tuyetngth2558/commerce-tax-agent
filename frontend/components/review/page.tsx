"use client";

import { useMemo } from "react";
import PageShell from "@/components/layout/PageShell";
import DocumentPreview from "@/components/review/DocumentPreview";
import ExtractedFieldsPanel from "@/components/review/ExtractedFieldsPanel";
import LedgerTable from "@/components/review/LedgerTable";
import ReconciliationSummary from "@/components/review/ReconciliationSummary";
import { loadResult } from "@/lib/session";
import { getOcrFields } from "@/lib/mapper";
import type { ProcessUploadResponse } from "@/types/api";

export default function ReviewPage() {
  const data = loadResult<ProcessUploadResponse>();

  const fields = useMemo(() => {
    if (!data) {
      return {
        vendor: "-",
        invoiceNumber: "-",
        date: "-",
        subtotal: 0,
        vatAmount: 0,
        total: 0,
      };
    }
    return getOcrFields(data);
  }, [data]);

  return (
    <PageShell
      title="OCR Review"
      subtitle="Review extracted fields and reconcile OCR with CSV data."
    >
      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <DocumentPreview />
        <div className="flex flex-col gap-6">
          <ExtractedFieldsPanel fields={fields} />
          <LedgerTable csvDetail={data?.financial_summary?.csv_detail} />
        </div>
      </div>

      <ReconciliationSummary
        revenue={data?.financial_summary?.total_revenue ?? 0}
        total={fields.total}
      />
    </PageShell>
  );
}