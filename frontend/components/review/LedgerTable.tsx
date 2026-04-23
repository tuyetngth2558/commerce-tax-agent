export default function LedgerTable({
  csvDetail,
}: {
  csvDetail?: Record<string, unknown> | null;
}) {
  const rowCount =
    typeof csvDetail?.row_count === "number" ? csvDetail.row_count : 0;
  const columns = Array.isArray(csvDetail?.columns)
    ? csvDetail.columns.filter((value): value is string => typeof value === "string")
    : [];

  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm">
      <h3 className="mb-4 text-lg font-bold">CSV Ledger</h3>

      <div className="mb-3 text-sm">
        <span className="font-semibold">Rows:</span> {rowCount}
      </div>

      <div className="rounded-xl bg-stone-50 p-4">
        <div className="mb-2 text-sm font-semibold">Columns</div>

        <div className="flex flex-wrap gap-2">
          {columns.length ? (
            columns.map((col) => (
              <span
                key={col}
                className="rounded-full bg-white px-3 py-1 text-xs"
              >
                {col}
              </span>
            ))
          ) : (
            <span className="text-sm text-stone-500">
              No column metadata available
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
