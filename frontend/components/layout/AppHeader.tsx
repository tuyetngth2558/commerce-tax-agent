export default function AppHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <header className="sticky top-0 z-10 flex items-center justify-between rounded-2xl bg-white/90 px-6 py-4 shadow-sm backdrop-blur">
      <div>
        <h2 className="text-xl font-bold tracking-tight">{title}</h2>
        {subtitle ? <p className="app-muted mt-1 text-sm">{subtitle}</p> : null}
      </div>
      <div>{actions}</div>
    </header>
  );
}