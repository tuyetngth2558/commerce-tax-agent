export default function SelectedFilesCard({
  csvFileName,
  imageFileName,
}: {
  csvFileName?: string;
  imageFileName?: string;
}) {
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-8 shadow-sm">
      <h4 className="mb-4 text-sm font-black uppercase tracking-[0.18em] text-stone-900">
        Selected Files
      </h4>

      <div className="space-y-4 text-sm">
        <div className="rounded-xl bg-stone-50 px-4 py-3">
          <div className="mb-1 font-semibold text-stone-900">Settlement CSV</div>
          <div className="text-stone-500">{csvFileName || "No file selected"}</div>
        </div>

        <div className="rounded-xl bg-stone-50 px-4 py-3">
          <div className="mb-1 font-semibold text-stone-900">Invoice Image / PDF</div>
          <div className="text-stone-500">{imageFileName || "No file selected"}</div>
        </div>
      </div>
    </div>
  );
}