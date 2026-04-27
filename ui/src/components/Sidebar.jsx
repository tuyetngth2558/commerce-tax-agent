export const MENU_ITEMS = [
  {
    id: "Upload",
    label: "Upload dữ liệu",
    icon: (
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
      </svg>
    ),
  },
  {
    id: "Process",
    label: "Xử lý dữ liệu",
    icon: (
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 3.104v5.714a2.25 2.25 0 01-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 014.5 0m0 0v5.714c0 .597.237 1.17.659 1.591L19.8 15.3M14.25 3.104c.251.023.501.05.75.082M19.8 15.3l-1.57.393A9.065 9.065 0 0112 15a9.065 9.065 0 00-6.23-.693L5 14.5m14.8.8l1.402 1.402c1.232 1.232.65 3.318-1.067 3.611A48.309 48.309 0 0112 21c-2.773 0-5.491-.235-8.135-.687-1.718-.293-2.3-2.379-1.067-3.61L5 14.5" />
      </svg>
    ),
  },
  {
    id: "Dashboard",
    label: "Dashboard",
    icon: (
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z" />
      </svg>
    ),
  },
  {
    id: "Explain",
    label: "Giải thích luật",
    icon: (
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 5.25h.008v.008H12v-.008z" />
      </svg>
    ),
  },
  {
    id: "Correction",
    label: "Sửa dữ liệu",
    icon: (
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125" />
      </svg>
    ),
  },
];

export default function Sidebar({
  activeId,
  onNavigate,
  footerNote,
  compact = false,
  docked = false,
}) {
  return (
    <aside
      className={`flex overflow-visible transition-all duration-300 ${
        compact && docked
          ? "flex-row items-center rounded-2xl border border-blue-100 bg-white/95 px-2 py-2 shadow-lg backdrop-blur-xl"
          : "h-full flex-col rounded-2xl shadow-sm"
      }`}
      style={{
        width: compact && docked ? "auto" : "100%",
        borderRight: compact && docked ? "none" : "1px solid rgba(148,163,184,0.18)",
        background: compact && docked
          ? "rgba(255,255,255,0.95)"
          : "linear-gradient(180deg, rgba(255,255,255,0.96) 0%, rgba(239,246,255,0.82) 100%)",
        flexShrink: 0,
      }}
    >
      <nav
        className={`${
          compact && docked
            ? "flex flex-row items-center gap-1"
            : `flex-1 px-3 py-4 space-y-1 ${compact ? "lg:px-2" : ""}`
        }`}
      >
        {MENU_ITEMS.map((item) => {
          const isActive = activeId === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate?.(item.id)}
              className={`sidebar-item group relative overflow-visible transition-all duration-200 ${
                compact && docked
                  ? "h-11 w-11 justify-center px-0"
                  : compact
                  ? "justify-center lg:h-12 lg:w-12 lg:px-0"
                  : "w-full text-left"
              } ${isActive ? "active" : ""}`}
              title={compact ? item.label : undefined}
            >
              <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center text-blue-600">
                {item.icon}
              </span>
              <span className={`truncate ${compact ? "sr-only" : ""}`}>{item.label}</span>
              {compact && (
                <span
                  className={`pointer-events-none absolute hidden whitespace-nowrap rounded-xl border border-blue-100 bg-white px-3 py-2 text-sm text-slate-700 opacity-0 shadow-xl transition-all duration-200 lg:block ${
                    docked
                      ? "left-1/2 top-[calc(100%+10px)] -translate-x-1/2 translate-y-2 lg:group-hover:translate-y-0"
                      : "left-[calc(100%+12px)] top-1/2 -translate-y-1/2 translate-x-2 lg:group-hover:translate-x-0"
                  } lg:group-hover:opacity-100`}
                >
                  {item.label}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {!compact && footerNote && (
        <div
          className="mx-3 mb-4 rounded-xl px-3 py-3 text-xs leading-relaxed"
          style={{
            border: "1px dashed rgba(59,130,246,0.24)",
            color: "#64748b",
          }}
        >
          {footerNote}
        </div>
      )}

      {!compact && (
        <div className="border-t border-slate-200 px-4 py-3">
          <p className="text-[10px] text-slate-400">MVP v1.0</p>
        </div>
      )}
    </aside>
  );
}
