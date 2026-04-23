import type { ProcessUploadResponse } from "@/types/api";

export function getOcrFields(data: ProcessUploadResponse) {
  const detail = data.financial_summary?.ocr_detail ?? {};
  return {
    vendor: detail.vendor ?? "-",
    invoiceNumber: detail.invoice_number ?? "-",
    date: detail.date ?? "-",
    subtotal: detail.subtotal ?? 0,
    vatAmount: detail.vat_amount ?? 0,
    total: detail.total ?? 0,
  };
}