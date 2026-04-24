type RecentUpload = {
  name: string;
  source: string;
  date: string;
  status: "Processed" | "Needs review" | "Queued";
};

const recentUploads: RecentUpload[] = [
  {
    name: "Q1_settlement_export.csv",
    source: "Marketplace settlement",
    date: "Apr 21, 2026",
    status: "Processed",
  },
  {
    name: "invoice_vendor_0042.pdf",
    source: "Supplier invoice",
    date: "Apr 20, 2026",
    status: "Needs review",
  },
  {
    name: "march_branch_recon.csv",
    source: "Internal ledger export",
    date: "Apr 18, 2026",
    status: "Queued",
  },
];

export default function RecentUploadsTable() {
  return (
    <section className="rounded-[28px] border border-[color:var(--outline)] bg-[color:var(--surface)] shadow-[0_16px_36px_rgba(18,60,49,0.07)]">
      <div className="flex flex-col gap-3 border-b border-[color:var(--outline)] px-6 py-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[color:var(--muted)]">
            Recent uploads
          </p>
          <h3 className="mt-2 text-xl font-semibold tracking-[-0.03em] text-[color:var(--text)]">
            Last processed bundles
          </h3>
        </div>
        <p className="text-sm text-[color:var(--muted)]">
          A compact history panel to mirror the Stitch dashboard layout.
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full border-collapse">
          <thead>
            <tr className="text-left">
              <th className="px-6 py-4 text-xs font-semibold uppercase tracking-[0.18em] text-[color:var(--muted)]">
                File
              </th>
              <th className="px-6 py-4 text-xs font-semibold uppercase tracking-[0.18em] text-[color:var(--muted)]">
                Source
              </th>
              <th className="px-6 py-4 text-xs font-semibold uppercase tracking-[0.18em] text-[color:var(--muted)]">
                Added
              </th>
              <th className="px-6 py-4 text-xs font-semibold uppercase tracking-[0.18em] text-[color:var(--muted)]">
                Status
              </th>
            </tr>
          </thead>
          <tbody>
            {recentUploads.map((item) => (
              <tr key={item.name} className="border-t border-[color:var(--outline)]">
                <td className="px-6 py-4 text-sm font-medium text-[color:var(--text)]">
                  {item.name}
                </td>
                <td className="px-6 py-4 text-sm text-[color:var(--muted)]">
                  {item.source}
                </td>
                <td className="px-6 py-4 text-sm text-[color:var(--muted)]">
                  {item.date}
                </td>
                <td className="px-6 py-4">
                  <StatusPill status={item.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function StatusPill({ status }: { status: RecentUpload["status"] }) {
  const classes =
    status === "Processed"
      ? "bg-emerald-100 text-emerald-800"
      : status === "Needs review"
        ? "bg-amber-100 text-amber-800"
        : "bg-slate-100 text-slate-700";

  return (
    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${classes}`}>
      {status}
    </span>
  );
}
