import AppSidebar from "./AppSidebar";
import AppHeader from "./AppHeader";

export default function PageShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#faf9f8]">
      <AppSidebar />
      <main className="ml-64 min-h-screen p-6">
        <div className="mx-auto flex max-w-7xl flex-col gap-6">
          <AppHeader title={title} subtitle={subtitle} actions={actions} />
          {children}
        </div>
      </main>
    </div>
  );
}