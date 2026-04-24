export default function SelectedFilesCard({
  csvFile,
  imageFile,
}: {
  csvFile: File | null;
  imageFile: File | null;
}) {
  const completedCount = [csvFile, imageFile].filter(Boolean).length;

  return (
    <section className="rounded-[28px] border border-[color:var(--outline)] bg-[color:var(--surface)] p-6 shadow-[0_16px_36px_rgba(18,60,49,0.07)]">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[color:var(--muted)]">
            Selected files
          </p>
          <h3 className="mt-2 text-xl font-semibold tracking-[-0.03em] text-[color:var(--text)]">
            Bundle progress
          </h3>
        </div>

        <div className="rounded-full bg-[color:var(--surface-low)] px-3 py-1 text-xs font-semibold text-[color:var(--primary)]">
          {completedCount}/2 ready
        </div>
      </div>

      <div className="mt-6 space-y-4">
        <FileRow
          title="Settlement CSV"
          fileName={csvFile?.name}
          helper="Structured transaction source"
        />
        <FileRow
          title="Invoice evidence"
          fileName={imageFile?.name}
          helper="Image or PDF for OCR"
        />
      </div>
    </section>
  );
}

function FileRow({
  title,
  fileName,
  helper,
}: {
  title: string;
  fileName?: string;
  helper: string;
}) {
  const ready = Boolean(fileName);

  return (
    <div className="rounded-[22px] bg-[color:var(--surface-low)] p-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-[color:var(--text)]">{title}</p>
          <p className="mt-1 text-sm text-[color:var(--muted)]">{helper}</p>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] ${
            ready
              ? "bg-emerald-100 text-emerald-800"
              : "bg-white text-[color:var(--muted)]"
          }`}
        >
          {ready ? "Ready" : "Missing"}
        </span>
      </div>

      <p className="mt-4 text-sm font-medium text-[color:var(--text)]">
        {fileName ?? "No file selected yet"}
      </p>
    </div>
  );
}
