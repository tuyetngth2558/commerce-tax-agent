export default function UploadHeroCard() {
  return (
    <section className="relative overflow-hidden rounded-[32px] border border-[color:var(--outline)] bg-[radial-gradient(circle_at_top_left,_rgba(255,255,255,0.92),_transparent_32%),linear-gradient(135deg,_#fff8f1_0%,_#fff1e6_50%,_#fde7d7_100%)] p-8 text-[color:var(--text)] shadow-[0_28px_60px_rgba(228,203,180,0.22)]">
      <div className="absolute -right-12 top-10 h-40 w-40 rounded-full bg-white/50 blur-3xl" />
      <div className="absolute bottom-0 right-0 h-32 w-32 rounded-tl-[32px] border-l border-t border-white/70 bg-white/45" />

      <div className="relative grid gap-8 lg:grid-cols-[1.3fr_0.7fr]">
        <div className="space-y-5">
          <span className="inline-flex rounded-full border border-[color:var(--outline)] bg-white/85 px-4 py-1 text-xs font-semibold uppercase tracking-[0.22em] text-[color:var(--primary-deep)]">
            Stitch-inspired intake
          </span>

          <div className="space-y-3">
            <h3 className="max-w-2xl text-3xl font-semibold tracking-[-0.04em] text-[color:var(--text)] sm:text-4xl">
              Upload financial evidence once, then move straight into review.
            </h3>
            <p className="max-w-2xl text-sm leading-6 text-[color:var(--muted)]">
              Pair one settlement CSV with one invoice image or PDF. We package
              the flow so validation, OCR readiness, and reconciliation context
              are visible before you send anything to the API.
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1">
          <MetricCard label="Target bundle" value="2 files" detail="1 CSV + 1 invoice" />
          <MetricCard label="Readiness" value="94%" detail="Template and checks aligned" />
          <MetricCard label="Turnaround" value="< 2 min" detail="Typical intake processing" />
        </div>
      </div>
    </section>
  );
}

function MetricCard({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div className="rounded-[24px] border border-white/80 bg-white/78 p-5 backdrop-blur-sm">
      <p className="text-xs uppercase tracking-[0.18em] text-[color:var(--muted)]">{label}</p>
      <p className="mt-3 text-3xl font-semibold tracking-[-0.04em] text-[color:var(--text)]">
        {value}
      </p>
      <p className="mt-2 text-sm text-[color:var(--muted)]">{detail}</p>
    </div>
  );
}
