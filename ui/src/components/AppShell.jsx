/**
 * AppShell – provides the bordered content container for frames.
 * `Sidebar` is intentionally NOT rendered here; it should be placed
 * outside the AppShell (e.g., in `App.jsx`) so it can be sticky under the header.
 */
export default function AppShell({ children }) {
  return (
    <div
      className="overflow-hidden rounded-3xl"
      style={{
        minHeight: "calc(100vh - 140px)",
        border: "1px solid rgba(255,255,255,0.07)",
        background: "rgba(255,255,255,0.015)",
      }}
    >
      <div className="relative">
        <div className="flex flex-col gap-4 p-5 min-h-full">
          {children}
        </div>
      </div>
    </div>
  );
}
