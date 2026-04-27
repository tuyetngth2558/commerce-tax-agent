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
    "inline-flex items-center justify-center gap-2 font-medium rounded-xl transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-white select-none";

  const sizes = {
    sm: "px-3 py-1.5 text-xs",
    md: "px-5 py-2.5 text-sm",
    lg: "px-7 py-3.5 text-base",
    xl: "px-9 py-4 text-lg",
  };

  const variants = {
    primary:
      "bg-blue-600 text-white shadow-sm hover:bg-blue-700 hover:scale-[1.02] focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:hover:shadow-none",
    secondary:
      "text-slate-600 bg-white hover:text-blue-700 hover:bg-blue-50 border border-slate-200 hover:border-blue-200 focus:ring-blue-500 disabled:opacity-40",
    ghost:
      "text-slate-600 hover:text-blue-700 hover:bg-blue-50 focus:ring-blue-500 disabled:opacity-40",
    danger:
      "bg-danger text-white hover:bg-red-500 hover:scale-[1.02] focus:ring-danger disabled:opacity-50",
    success:
      "bg-success text-neutral-950 hover:bg-green-400 hover:scale-[1.02] focus:ring-success disabled:opacity-50",
    outline:
      "border border-blue-200 text-blue-700 bg-white hover:bg-blue-50 hover:border-blue-300 focus:ring-blue-500 disabled:opacity-40",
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
