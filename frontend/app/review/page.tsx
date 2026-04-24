"use client";

import { useRouter } from "next/navigation";
import PageShell from "@/components/layout/PageShell";
import DocumentPreview from "@/components/review/DocumentPreview";
import ExtractedFieldsPanel from "@/components/review/ExtractedFieldsPanel";
import LedgerTable from "@/components/review/LedgerTable";
import ReconciliationSummary from "@/components/review/ReconciliationSummary";
import { loadResult } from "@/lib/session";
import { getOcrFields } from "@/lib/mapper";
import type { ProcessUploadResponse } from "@/types/api";

export default function ReviewPage() {
  const router = useRouter();
  const data = loadResult<ProcessUploadResponse>();

  if (!data) {
    return (
      <PageShell
        title="OCR Review"
        subtitle="No processed result found yet."
        actions={
          <button
            onClick={() => router.push("/upload")}
            className="app-btn-primary"
          >
            Go to Upload
          </button>
        }
      >
        <div className="rounded-2xl bg-white p-8 shadow-sm">
          <h3 className="text-lg font-bold">No review data available</h3>
          <p className="mt-2 text-sm text-stone-500">
            Please upload and process a CSV file and an invoice image first.
          </p>
        </div>
      </PageShell>
    );
  }

  const fields = getOcrFields(data);

  const revenue = data.financial_summary?.total_revenue ?? 0;
  const ocrTotal = Number(fields.total ?? 0);

  return (
    <PageShell
      title="OCR Review"
      subtitle="Validate extracted invoice data against your CSV ledger."
      actions={
        <button
          onClick={() => router.push("/dashboard")}
          className="app-btn-primary"
        >
          Continue to Dashboard
        </button>
      }
    >
      <div className="grid gap-8 xl:grid-cols-[1.1fr_0.9fr]">
        <DocumentPreview />

        <div className="flex flex-col gap-6">
          <ExtractedFieldsPanel fields={fields} />
          <LedgerTable csvDetail={data.financial_summary?.csv_detail} />
        </div>
      </div>

      <div className="mt-8">
        <ReconciliationSummary revenue={revenue} total={ocrTotal} />
      </div>
    </PageShell>
  );
}