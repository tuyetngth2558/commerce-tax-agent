export default function StatusBadge({ status = "pending", children }) {
  const configs = {
    active: {
      class: "bg-success/10 text-success-text border-success/20",
      dot: "bg-success",
    },
    pending: {
      class: "bg-amber-500/10 text-warning-text border-amber-500/20",
      dot: "bg-warning",
    },
    error: {
      class: "bg-danger/10 text-danger-text border-danger/20",
      dot: "bg-danger",
    },
    info: {
      class: "bg-indigo-500/10 text-brand-indigo-light border-indigo-500/20",
      dot: "bg-brand-primary",
    },
    guest: {
      class: "bg-white/5 text-ink-low border-white/10",
      dot: "bg-ink-low",
    },
  };

  const cfg = configs[status] || configs.info;

  return (
    <span
      className={`status-dot border ${cfg.class}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot} animate-pulse-slow`} />
      {children}
    </span>
  );
}
