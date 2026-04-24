import Button from "./Button";

/**
 * Topbar – breadcrumb + action buttons (right side)
 * Props:
 *   crumbs: string (e.g. "Home / Upload / Tax MVP")
 *   actions: Array<{ label, variant?, onClick?, roles? }>
 */
export default function Topbar({ crumbs = "", actions = [] }) {
  return (
    <div
      className="flex flex-shrink-0 items-center justify-between gap-4 rounded-2xl px-5"
      style={{
        height: "52px",
        background: "rgba(255,255,255,0.04)",
        border: "1px solid rgba(255,255,255,0.07)",
      }}
    >
      {/* Breadcrumbs */}
      <p className="text-xs text-white/40 truncate min-w-0">
        {crumbs.split("/").map((part, i, arr) => (
          <span key={i}>
            <span className={i === arr.length - 1 ? "text-white/70 font-medium" : ""}>
              {part.trim()}
            </span>
            {i < arr.length - 1 && (
              <span className="mx-1.5 text-white/20">/</span>
            )}
          </span>
        ))}
      </p>

      {/* Actions */}
      {actions.length > 0 && (
        <div className="flex flex-shrink-0 items-center gap-2">
          {actions.map((action, i) => (
            <Button
              key={i}
              size="sm"
              variant={action.variant || "secondary"}
              onClick={action.onClick}
              disabled={action.disabled}
            >
              {action.label}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
