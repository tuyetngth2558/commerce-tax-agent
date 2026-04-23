export default function LedgerTable({
  csvDetail,
}: {
  csvDetail?: Record<string, any> | null;
}) {
  const rowCount = csvDetail?.row_count ?? 0;
  const columns: string[] = csvDetail?.columns ?? [];

  return (
    <div className="app-card p-5">
      <h3 className="mb-4 text-lg font-bold">CSV ledger source</h3>
      <div className="mb-3 text-sm">
        <span className="font-semibold">Row count:</span> {rowCount}
      </div>
      <div className="rounded-xl bg-stone-50 p-4 text-sm">
        <div className="mb-2 font-semibold">Columns</div>
        <div className="flex flex-wrap gap-2">
          {columns.length ? (
            columns.map((col) => (
              <span key={col} className="rounded-full bg-white px-3 py-1 text-xs">
                {col}
              </span>
            ))
          ) : (
            <span className="app-muted">No column metadata available</span>
          )}
        </div>
      </div>
    </div>
  );
}