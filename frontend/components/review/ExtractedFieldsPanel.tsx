import { formatCurrency } from "@/lib/format";

export default function ExtractedFieldsPanel({
  fields,
}: {
  fields: {
    vendor: string;
    invoiceNumber: string;
    date: string;
    subtotal: number;
    vatAmount: number;
    total: number;
  };
}) {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm">
      <h3 className="mb-4 text-lg font-bold">Extracted Fields (OCR)</h3>

      <div className="space-y-3 text-sm">
        <Field label="Vendor" value={fields.vendor} />
        <Field label="Invoice Number" value={fields.invoiceNumber} />
        <Field label="Date" value={fields.date} />
        <Field label="Subtotal" value={formatCurrency(fields.subtotal)} />
        <Field label="VAT" value={formatCurrency(fields.vatAmount)} />
        <Field label="Total" value={formatCurrency(fields.total)} highlight />
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-xl px-4 py-3 ${
        highlight ? "bg-red-50" : "bg-stone-50"
      }`}
    >
      <div className="mb-1 text-xs font-bold uppercase tracking-wider text-stone-500">
        {label}
      </div>
      <div
        className={`font-semibold ${
          highlight ? "text-red-700" : "text-stone-900"
        }`}
      >
        {value}
      </div>
    </div>
  );
}