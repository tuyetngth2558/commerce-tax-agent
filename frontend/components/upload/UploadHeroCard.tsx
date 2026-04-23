export default function UploadHeroCard() {
  return (
    <section className="relative overflow-hidden rounded-[32px] bg-[radial-gradient(circle_at_top_left,_rgba(255,255,255,0.28),_transparent_32%),linear-gradient(135deg,_#123c31_0%,_#1e5a46_55%,_#98c9b8_140%)] p-8 text-white shadow-[0_28px_60px_rgba(0,45,32,0.24)]">
      <div className="absolute -right-12 top-10 h-40 w-40 rounded-full bg-white/10 blur-3xl" />
      <div className="absolute bottom-0 right-0 h-32 w-32 rounded-tl-[32px] border-l border-t border-white/10 bg-white/5" />

      <div className="relative grid gap-8 lg:grid-cols-[1.3fr_0.7fr]">
        <div className="space-y-5">
          <span className="inline-flex rounded-full border border-white/15 bg-white/10 px-4 py-1 text-xs font-semibold uppercase tracking-[0.22em] text-white/80">
            Stitch-inspired intake
          </span>

          <div className="space-y-3">
            <h3 className="max-w-2xl text-3xl font-semibold tracking-[-0.04em] text-white sm:text-4xl">
              Upload financial evidence once, then move straight into review.
            </h3>
            <p className="max-w-2xl text-sm leading-6 text-emerald-50/88">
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
    <div className="rounded-[24px] border border-white/12 bg-white/10 p-5 backdrop-blur-sm">
      <p className="text-xs uppercase tracking-[0.18em] text-white/62">{label}</p>
      <p className="mt-3 text-3xl font-semibold tracking-[-0.04em] text-white">
        {value}
      </p>
      <p className="mt-2 text-sm text-emerald-50/78">{detail}</p>
    </div>
  );
}
