import { useMemo, useState } from "react";
import { parseVnd, formatVnd } from "./formatters";
import { processMock } from "./mockData";

export default function useFlowController() {
  const [activeView, setActiveView] = useState("Upload");
  const [showExplain, setShowExplain] = useState(false);
  const [showCorrection, setShowCorrection] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [ocrValue, setOcrValue] = useState(formatVnd(processMock.vlmResult.totalAmount));
  const [formValue, setFormValue] = useState("18.200.000");
  const [activeFrame, setActiveFrame] = useState(1);

  const dashboardData = useMemo(() => {
    const recalculated = activeView === "Recalculate";
    const baseTax = processMock.dashboard.estimatedTax;
    const baseAlerts = processMock.dashboard.alertsCount;
    const baseAnnualized = processMock.taxResult.annualizedRevenue;
    const correction = parseVnd(formValue) - processMock.vlmResult.totalAmount;
    const adjustedTax = Math.max(0, baseTax + Math.round(correction * 0.01));

    return {
      revenue: formatVnd(baseAnnualized),
      tax: formatVnd(recalculated ? adjustedTax : baseTax),
      alerts: String(recalculated ? Math.max(1, baseAlerts - 1) : baseAlerts),
      statusTone: recalculated ? "warning" : "danger",
      statusText: recalculated ? "Đã giảm cảnh báo sau chỉnh sửa" : "Cần xác nhận dữ liệu OCR"
    };
  }, [activeView, formValue]);

  const navigate = (view) => {
    setActiveView(view);
    const mappedFrame = processMock.frameModes.find((item) => item.view === view);
    if (mappedFrame) {
      setActiveFrame(mappedFrame.id);
    }

    if (view === "Explain") {
      setShowExplain(true);
      setShowCorrection(false);
      return;
    }

    if (view === "Correction") {
      setShowCorrection(true);
      setShowExplain(false);
      return;
    }

    if (view === "Recalculate") {
      setShowExplain(false);
      setShowCorrection(false);
      setShowToast(true);
      setOcrValue(formatVnd(parseVnd(formValue)));
      setTimeout(() => setShowToast(false), 2600);
      return;
    }

    setShowExplain(false);
    setShowCorrection(false);
  };

  const runDemo = (view) => {
    if (view === "upload") {
      navigate("Upload");
    } else if (view === "process") {
      navigate("Process");
    } else if (view === "explain") {
      navigate("Explain");
    } else if (view === "correct") {
      navigate("Correction");
    } else if (view === "recalculate") {
      navigate("Recalculate");
    } else {
      // Default full reset
      setActiveView("Upload");
      setActiveFrame(1);
      setShowExplain(false);
      setShowCorrection(false);
      setShowToast(false);
    }
  };

  const setFrameMode = (frameId) => {
    const frame = processMock.frameModes.find((item) => item.id === frameId);
    if (!frame) return;
    navigate(frame.view);
    setActiveFrame(frameId);
  };

  return {
    activeView,
    dashboardData,
    showExplain,
    showCorrection,
    showToast,
    ocrValue,
    formValue,
    activeFrame,
    setFormValue,
    navigate,
    setFrameMode,
    runDemo,
    closeExplain: () => setShowExplain(false),
    closeCorrection: () => setShowCorrection(false)
  };
}
