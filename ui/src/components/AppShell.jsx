import Sidebar from "./Sidebar";

/**
 * AppShell – wraps Sidebar + scrollable main content area.
 * Each Frame component renders inside the `children` slot.
 *
 * Props:
 *   activeMenu: string – which sidebar item is active
 *   onNavigate: fn
 *   footerNote: string (optional)
 */
export default function AppShell({ children, activeMenu, onNavigate, footerNote }) {
  return (
    <div
      className="flex overflow-hidden rounded-3xl"
      style={{
        minHeight: "calc(100vh - 140px)",
        border: "1px solid rgba(255,255,255,0.07)",
        background: "rgba(255,255,255,0.015)",
      }}
    >
      <Sidebar activeId={activeMenu} onNavigate={onNavigate} footerNote={footerNote} />

      {/* Main scrollable area */}
      <div className="relative flex-1 overflow-y-auto">
        <div className="flex flex-col gap-4 p-5 min-h-full">
          {children}
        </div>
      </div>
    </div>
  );
}
