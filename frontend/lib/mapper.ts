import type { ProcessUploadResponse } from "@/types/api";

export function getOcrFields(data: ProcessUploadResponse | null | undefined) {
  const detail = data?.financial_summary?.ocr_detail ?? {};

  return {
    vendor: detail.vendor ?? "-",
    invoiceNumber: detail.invoice_number ?? "-",
    date: detail.date ?? "-",
    subtotal: Number(detail.subtotal ?? 0),
    vatAmount: Number(detail.vat_amount ?? 0),
    total: Number(detail.total ?? 0),
  };
}