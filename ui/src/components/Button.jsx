export default function Button({
  children,
  variant = "primary",
  size = "md",
  className = "",
  disabled = false,
  type = "button",
  onClick,
  icon,
  iconRight,
}) {
  const base =
    "inline-flex items-center justify-center gap-2 font-medium rounded-xl transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-neutral-900 select-none";

  const sizes = {
    sm: "px-3 py-1.5 text-xs",
    md: "px-5 py-2.5 text-sm",
    lg: "px-7 py-3.5 text-base",
    xl: "px-9 py-4 text-lg",
  };

  const variants = {
    primary:
      "bg-brand-gradient text-white shadow-glow-sm hover:shadow-glow hover:scale-[1.02] focus:ring-brand-primary disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:hover:shadow-none",
    secondary:
      "text-ink-medium hover:text-white hover:bg-white/8 border border-white/10 hover:border-white/20 focus:ring-neutral-500 disabled:opacity-40",
    ghost:
      "text-ink-medium hover:text-white hover:bg-white/5 focus:ring-neutral-500 disabled:opacity-40",
    danger:
      "bg-danger text-white hover:bg-red-500 hover:scale-[1.02] focus:ring-danger disabled:opacity-50",
    success:
      "bg-success text-neutral-950 hover:bg-green-400 hover:scale-[1.02] focus:ring-success disabled:opacity-50",
    outline:
      "border border-brand-primary/40 text-brand-indigo-light hover:bg-brand-primary/10 hover:border-brand-primary/60 focus:ring-brand-primary disabled:opacity-40",
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`${base} ${sizes[size] || sizes.md} ${variants[variant] || variants.primary} ${className}`}
    >
      {icon && <span className="flex-shrink-0">{icon}</span>}
      {children}
      {iconRight && <span className="flex-shrink-0">{iconRight}</span>}
    </button>
  );
}
