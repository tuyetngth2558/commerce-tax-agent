export default function Card({
  children,
  title,
  subtitle,
  className = "",
  headerAction,
  noPadding = false,
  glow = false,
  style,
}) {
  return (
    <div
      className={`card-premium ${glow ? "hover-glow" : ""} ${className}`}
      style={style}
    >
      {(title || headerAction) && (
        <div className="flex items-center justify-between border-b border-white/5 px-5 py-3.5">
          <div>
            <p className="text-sm font-semibold text-ink-high">{title}</p>
            {subtitle && <p className="mt-0.5 text-xs text-ink-low">{subtitle}</p>}
          </div>
          {headerAction && <div className="flex-shrink-0">{headerAction}</div>}
        </div>
      )}
      <div className={noPadding ? "" : "p-5"}>{children}</div>
    </div>
  );
}
