const checklistItems = [
  {
    title: "OCR-friendly evidence",
    description:
      "Invoices should be sharp, upright, and readable so extraction has enough signal.",
  },
  {
    title: "Consistent bundle pairing",
    description:
      "One settlement CSV and one invoice asset keeps the review flow deterministic.",
  },
  {
    title: "Processing guardrails",
    description:
      "Keep each file under 50 MB and prefer export names that make the source obvious.",
  },
];

export default function UploadChecklist() {
  return (
    <section className="rounded-[28px] border border-[color:var(--outline)] bg-[color:var(--surface)] p-6 shadow-[0_16px_36px_rgba(18,60,49,0.07)]">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[color:var(--muted)]">
            Intake checklist
          </p>
          <h3 className="mt-2 text-xl font-semibold tracking-[-0.03em] text-[color:var(--text)]">
            Before sending the bundle
          </h3>
        </div>
        <span className="rounded-full bg-[color:var(--surface-low)] px-3 py-1 text-xs font-semibold text-[color:var(--primary)]">
          3 checks
        </span>
      </div>

      <div className="mt-6 space-y-4">
        {checklistItems.map((item, index) => (
          <div
            key={item.title}
            className="grid grid-cols-[auto_1fr] gap-4 rounded-[22px] bg-[color:var(--surface-low)] p-4"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white text-sm font-semibold text-[color:var(--primary)]">
              0{index + 1}
            </span>
            <div>
              <p className="text-sm font-semibold text-[color:var(--text)]">{item.title}</p>
              <p className="mt-1 text-sm leading-6 text-[color:var(--muted)]">
                {item.description}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
