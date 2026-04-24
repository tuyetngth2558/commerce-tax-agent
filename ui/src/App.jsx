import { useEffect, useRef, useState } from "react";
import Header from "./components/Header";
import Sidebar from "./components/Sidebar";
import AppShell from "./components/AppShell";
import Footer from "./components/Footer";
import useAuthSession from "./features/useAuthSession";
import LoginGate from "./features/LoginGate";
import useFlowController from "./features/FlowController";

// Frames
import Frame01Upload from "./frames/Frame01Upload";
import Frame02Selected from "./frames/Frame02Selected";
import Frame03Process from "./frames/Frame03Process";
import Frame04Dashboard from "./frames/Frame04Dashboard";
import Frame05Warning from "./frames/Frame05Warning";
import Frame06Explain from "./frames/Frame06Explain";
import Frame07Correction from "./frames/Frame07Correction";
import Frame08Success from "./frames/Frame08Success";
import Frame09Errors from "./frames/Frame09Errors";

/** Frame label map for the switcher bar */
const FRAME_LIST = [
  { id: 1, label: "01 · Upload", title: "Upload Default" },
  { id: 2, label: "02 · Selected", title: "Upload Selected" },
  { id: 3, label: "03 · Process", title: "VLM Review" },
  { id: 4, label: "04 · Dashboard", title: "Dashboard Clean" },
  { id: 5, label: "05 · Warning", title: "Dashboard Warning" },
  { id: 6, label: "06 · Explain", title: "Explain Tax Modal" },
  { id: 7, label: "07 · Correction", title: "Correction Drawer" },
  { id: 8, label: "08 · Success", title: "Recalculated" },
  { id: 9, label: "09 · Errors", title: "Error States" },
];

/** Map frame ID → view name (for sidebar active state) */
const FRAME_TO_VIEW = {
  1: "Upload",
  2: "Upload",
  3: "Process",
  4: "Dashboard",
  5: "Dashboard",
  6: "Explain",
  7: "Correction",
  8: "Dashboard",
  9: "Dashboard",
};

export default function App() {
  const footerRef = useRef(null);
  const auth = useAuthSession();
  const {
    activeView,
    dashboardData,
    formValue,
    ocrValue,
    activeFrame,
    issueDate,
    legalBasis,
    confirmationMessage,
    alerts,
    showToast,
    loading,
    error,
    extraction,
    csvFile,
    invoiceFile,
    setFormValue,
    setIssueDate,
    navigate,
    setFrameMode,
    onSelectCsvFile,
    onSelectInvoiceFile,
    onStartProcessing,
    onRecalculate,
  } = useFlowController();
  const [isSidebarCompact, setIsSidebarCompact] = useState(false);

  useEffect(() => {
    const footerElement = footerRef.current;
    if (!footerElement) return undefined;

    const updateCompactSidebar = () => {
      const isDesktop = window.innerWidth >= 1024;
      if (!isDesktop) {
        setIsSidebarCompact(false);
        return;
      }

      const footerRect = footerElement.getBoundingClientRect();
      const footerReachedViewport = footerRect.top <= window.innerHeight;
      setIsSidebarCompact(footerReachedViewport);
    };

    updateCompactSidebar();

    window.addEventListener("scroll", updateCompactSidebar, { passive: true });
    window.addEventListener("resize", updateCompactSidebar);

    return () => {
      window.removeEventListener("scroll", updateCompactSidebar);
      window.removeEventListener("resize", updateCompactSidebar);
    };
  }, []);

  if (!auth.isAuthed) {
    return <LoginGate onLogin={auth.login} loading={auth.loading} />;
  }

  // Derive active frame from controller
  const currentFrame = activeFrame || 1;

  /** Navigate and automatically pick the representative frame */
  const handleNavigate = (viewOrFrame) => {
    // If it's a number, go directly to that frame
    if (typeof viewOrFrame === "number") {
      setFrameMode(viewOrFrame);
      return;
    }
    navigate(viewOrFrame);
  };

  // Choose which frame component to render
  const renderFrame = () => {
    const props = {
      onNavigate: (v) => {
        // Support both view names and frame IDs
        if (typeof v === "number") {
          setFrameMode(v);
        } else {
          navigate(v);
        }
      },
      dashboardData,
      formValue,
      ocrValue,
      issueDate,
      extraction,
      csvFile,
      invoiceFile,
      loading,
      error,
      onFormChange: setFormValue,
      onIssueDateChange: setIssueDate,
      onSelectCsvFile,
      onSelectInvoiceFile,
      onStartProcessing,
      onRecalculate,
      legalBasis,
      confirmationMessage,
      alerts,
      showToast,
    };

    switch (currentFrame) {
      case 1: return <Frame01Upload {...props} />;
      case 2: return <Frame02Selected {...props} />;
      case 3: return <Frame03Process {...props} />;
      case 4: return <Frame04Dashboard {...props} />;
      case 5: return <Frame05Warning {...props} />;
      case 6: return <Frame06Explain {...props} />;
      case 7: return <Frame07Correction {...props} />;
      case 8: return <Frame08Success {...props} />;
      case 9: return <Frame09Errors {...props} />;
      default: return <Frame01Upload {...props} />;
    }
  };

  const currentFrameMeta = FRAME_LIST.find((f) => f.id === currentFrame);

  return (
    <div
      className="min-h-screen"
      style={{ background: "linear-gradient(180deg, #0A0A0F 0%, #0D0D16 100%)" }}
    >
      {/* Global Header */}
      <Header
        activeView={FRAME_TO_VIEW[currentFrame]}
        onNavigate={handleNavigate}
        onStartDemo={() => setFrameMode(1)}
        auth={auth}
        compactNavVisible={isSidebarCompact}
      />

      <main className="container-shell flex flex-col gap-6 pb-20 pt-6 lg:flex-row lg:items-start">
        {/* ── Frame Switcher Bar ── */}
        {/* <div
          className="mb-5 rounded-2xl p-1.5 overflow-x-auto scrollbar-hide"
          style={{
            background: "rgba(255,255,255,0.03)",
            border: "1px solid rgba(255,255,255,0.07)",
          }}
        >
          <div className="flex items-center gap-1 min-w-max">
            <span className="flex-shrink-0 pl-2 text-xs font-semibold uppercase tracking-wider text-white/25 pr-2">
              Frame
            </span>
            {FRAME_LIST.map((frame) => (
              <button
                key={frame.id}
                onClick={() => setFrameMode(frame.id)}
                className={`flex-shrink-0 rounded-xl px-3.5 py-2 text-xs font-medium transition-all duration-200 ${
                  currentFrame === frame.id
                    ? "bg-gradient-to-br from-indigo-500 to-violet-500 text-white shadow-glow-sm"
                    : "text-white/35 hover:bg-white/6 hover:text-white/65"
                }`}
              >
                {frame.label}
              </button>
            ))}
          </div>
        </div> */}

        {/* ── Frame Label ── */}
        {/* <div
          className="mb-4 flex items-center gap-3 rounded-2xl px-5 py-3 animate-fade-in"
          style={{
            background: "rgba(99,102,241,0.06)",
            border: "1px solid rgba(99,102,241,0.15)",
          }}
        >
          <div
            className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg text-xs font-bold text-indigo-300"
            style={{ background: "rgba(99,102,241,0.2)" }}
          >
            {String(currentFrame).padStart(2, "0")}
          </div>
          <div>
            <span className="text-sm font-semibold text-indigo-300">{currentFrameMeta?.title}</span>
            <span className="ml-2 text-xs text-white/30">{currentFrameMeta?.label}</span>
          </div>
        </div> */}
        {!isSidebarCompact && (
          <div className="w-full transition-all duration-300 lg:sticky lg:top-[calc(var(--nav-height,72px)+16px)] lg:w-[240px] lg:self-start">
            <Sidebar
              activeId={FRAME_TO_VIEW[currentFrame]}
              onNavigate={handleNavigate}
              footerNote={confirmationMessage}
            />
          </div>
        )}
        {/* ── Active Frame ── */}
        <div className="min-w-0 flex-1">
          {/* <div
            className="mb-4 flex items-center gap-3 rounded-2xl px-5 py-3 animate-fade-in"
            style={{
              background: "rgba(99,102,241,0.06)",
              border: "1px solid rgba(99,102,241,0.15)",
            }}
          > */}
            {/* <div
              className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg text-xs font-bold text-indigo-300"
              style={{ background: "rgba(99,102,241,0.2)" }}
            >
              {String(currentFrame).padStart(2, "0")}
            </div> */}
            {/* <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-[0.18em] text-white/35">
                Current Frame
              </p>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-indigo-300">
                  {currentFrameMeta?.title}
                </span>
                <span className="text-xs text-white/30">
                  {currentFrameMeta?.label}
                </span>
              </div>
            </div> */}
          {/* </div> */}
          <AppShell>
            <div className="animate-slide-up" key={currentFrame}>
              {renderFrame()}
            </div>
          </AppShell>
        </div>
      </main>
      <div ref={footerRef}>
        <Footer />
      </div>
    </div>
  );
}
