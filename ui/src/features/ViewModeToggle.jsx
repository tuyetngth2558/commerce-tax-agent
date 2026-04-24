export default function ViewModeToggle({ activeFrame, onSelectFrame }) {
  const frames = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  const labels = {
    1: "Upload",
    2: "Selected",
    3: "Process",
    4: "Dashboard",
    5: "Warning",
    6: "Explain",
    7: "Correction",
    8: "Success",
    9: "Errors",
  };

  return (
    <div className="mb-5 flex items-center gap-2 overflow-x-auto scrollbar-hide rounded-2xl border border-white/6 bg-white/3 p-1.5">
      <span className="flex-shrink-0 pl-2 text-xs text-ink-low font-medium">Frame:</span>
      <div className="flex gap-1">
        {frames.map((id) => (
          <button
            key={id}
            onClick={() => onSelectFrame?.(id)}
            className={`flex-shrink-0 rounded-xl px-3 py-1.5 text-xs font-medium transition-all duration-150 ${
              activeFrame === id
                ? "bg-gradient-to-br from-indigo-500 to-violet-500 text-white shadow-glow-sm"
                : "text-ink-low hover:bg-white/8 hover:text-ink-medium"
            }`}
          >
            {String(id).padStart(2, "0")} · {labels[id]}
          </button>
        ))}
      </div>
    </div>
  );
}
