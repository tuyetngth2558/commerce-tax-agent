import { useEffect, useMemo, useRef, useState } from "react";
import { formatVnd, parseVnd } from "./formatters";
import { getExplain, getExtraction, getTax, postCorrection, uploadFiles } from "./api";

const POLL_MS = 1500;

function toAlertUi(alerts = []) {
  return alerts.map((alert) => ({
    type: alert.code || "ALERT",
    severity: alert.level === "WARNING" ? "high" : "medium",
    message: alert.message || "",
    actionLabel: "Xem giai thich",
  }));
}

export default function useFlowController() {
  const [activeView, setActiveView] = useState("Upload");
  const [activeFrame, setActiveFrame] = useState(1);
  const [showToast, setShowToast] = useState(false);

  const [csvFile, setCsvFile] = useState(null);
  const [invoiceFile, setInvoiceFile] = useState(null);
  const [jobId, setJobId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [extraction, setExtraction] = useState(null);
  const [taxResponse, setTaxResponse] = useState(null);
  const [explainResponse, setExplainResponse] = useState(null);

  const [ocrValue, setOcrValue] = useState("0");
  const [formValue, setFormValue] = useState("");
  const [issueDate, setIssueDate] = useState("");
  const pollRef = useRef(null);

  const hasSelectedFiles = Boolean(csvFile);

  const dashboardData = useMemo(() => {
    return taxResponse?.dashboard || {
      revenue: "0",
      tax: "0",
      alerts: "0",
      statusTone: "warning",
      statusText: "Chua co du lieu",
    };
  }, [taxResponse]);

  const legalBasis = explainResponse?.legalBasis || [];
  const confirmationMessage = explainResponse?.confirmationMessage || "He thong da san sang giai thich.";
  const alerts = useMemo(() => toAlertUi(taxResponse?.alerts || []), [taxResponse]);

  const stopPolling = () => {
    if (pollRef.current) {
      window.clearTimeout(pollRef.current);
      pollRef.current = null;
    }
  };

  const loadCompletedResults = async (nextJobId) => {
    const [extractionData, taxData, explainData] = await Promise.all([
      getExtraction(nextJobId),
      getTax(nextJobId),
      getExplain(nextJobId),
    ]);

    setExtraction(extractionData);
    setTaxResponse(taxData);
    setExplainResponse(explainData);

    const ocrTotal = extractionData?.ocr_result?.total ?? 0;
    const formattedTotal = formatVnd(ocrTotal);
    setOcrValue(formattedTotal);
    setFormValue(formattedTotal);
    setIssueDate(extractionData?.ocr_result?.issue_date || "");

    const hasAlerts = Number(taxData?.dashboard?.alerts_count || taxData?.dashboard?.alerts || 0) > 0;
    setActiveView("Dashboard");
    setActiveFrame(hasAlerts ? 5 : 4);
  };

  const pollJob = async (nextJobId) => {
    try {
      const extractionData = await getExtraction(nextJobId);
      setExtraction(extractionData);

      if (extractionData?.status === "processing") {
        pollRef.current = window.setTimeout(() => pollJob(nextJobId), POLL_MS);
        return;
      }

      await loadCompletedResults(nextJobId);
      setLoading(false);
    } catch (err) {
      setError(err?.message || "Khong the lay ket qua xu ly.");
      setLoading(false);
      setActiveView("Dashboard");
      setActiveFrame(9);
    }
  };

  useEffect(() => () => stopPolling(), []);

  const startProcessing = async () => {
    if (!csvFile) {
      setError("Can chon file CSV truoc khi xu ly.");
      return;
    }

    setLoading(true);
    setError("");
    setExtraction(null);
    setTaxResponse(null);
    setExplainResponse(null);
    setActiveView("Process");
    setActiveFrame(3);

    try {
      const uploadData = await uploadFiles({ csvFile, invoiceFile });
      setJobId(uploadData.job_id);
      await pollJob(uploadData.job_id);
    } catch (err) {
      setError(err?.message || "Upload that bai.");
      setLoading(false);
      setActiveFrame(9);
    }
  };

  const runCorrection = async () => {
    if (!jobId) return;

    setLoading(true);
    setError("");
    try {
      const payload = { total_amount: parseVnd(formValue) };
      if (issueDate) {
        payload.issue_date = issueDate;
      }
      const correctionData = await postCorrection(jobId, payload);
      const explainData = await getExplain(jobId);
      setTaxResponse({
        job_id: jobId,
        status: "done",
        tax_result: correctionData.tax_result,
        dashboard: correctionData.dashboard,
        alerts: correctionData.alerts,
      });
      setExplainResponse(explainData);
      setOcrValue(formatVnd(correctionData?.ocr_result?.total || parseVnd(formValue)));
      setIssueDate(correctionData?.ocr_result?.issue_date || issueDate);
      setShowToast(true);
      setActiveView("Dashboard");
      setActiveFrame(8);
      window.setTimeout(() => setShowToast(false), 2600);
    } catch (err) {
      setError(err?.message || "Tinh lai that bai.");
      setActiveFrame(9);
    } finally {
      setLoading(false);
    }
  };

  const navigate = (view) => {
    setActiveView(view);

    if (view === "Upload") {
      setActiveFrame(hasSelectedFiles ? 2 : 1);
      return;
    }
    if (view === "Process") {
      setActiveFrame(3);
      if (!jobId && hasSelectedFiles) {
        void startProcessing();
      }
      return;
    }
    if (view === "Dashboard") {
      const hasAlerts = Number(dashboardData?.alerts || 0) > 0;
      setActiveFrame(hasAlerts ? 5 : 4);
      return;
    }
    if (view === "Explain") {
      setActiveFrame(6);
      return;
    }
    if (view === "Correction") {
      setActiveFrame(7);
      return;
    }
    if (view === "Recalculate") {
      void runCorrection();
      return;
    }
  };

  const setFrameMode = (frameId) => {
    setActiveFrame(frameId);
    switch (frameId) {
      case 1:
      case 2:
        setActiveView("Upload");
        break;
      case 3:
        setActiveView("Process");
        break;
      case 4:
      case 5:
      case 8:
      case 9:
        setActiveView("Dashboard");
        break;
      case 6:
        setActiveView("Explain");
        break;
      case 7:
        setActiveView("Correction");
        break;
      default:
        setActiveView("Upload");
    }
  };

  const selectCsvFile = (file) => {
    setCsvFile(file || null);
    setError("");
    setActiveView("Upload");
    setActiveFrame(file ? 2 : 1);
  };

  const selectInvoiceFile = (file) => {
    setInvoiceFile(file || null);
    setError("");
    setActiveView("Upload");
    setActiveFrame(csvFile || file ? 2 : 1);
  };

  return {
    activeView,
    activeFrame,
    dashboardData,
    formValue,
    ocrValue,
    issueDate,
    legalBasis,
    confirmationMessage,
    alerts,
    loading,
    error,
    jobId,
    extraction,
    csvFile,
    invoiceFile,
    showToast,
    setFormValue,
    setIssueDate,
    navigate,
    setFrameMode,
    onSelectCsvFile: selectCsvFile,
    onSelectInvoiceFile: selectInvoiceFile,
    onStartProcessing: startProcessing,
    onRecalculate: runCorrection,
  };
}
