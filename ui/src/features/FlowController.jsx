import { useEffect, useMemo, useRef, useState } from "react";
import { formatVnd, parseVnd } from "./formatters";
import { getExplain, getExtraction, getTax, postCorrection, uploadFile, uploadFiles } from "./api";

const POLL_MS = 1500;

function toAlertUi(alerts = []) {
  return alerts.map((alert) => ({
    type: alert.code || "ALERT",
    severity: alert.level === "WARNING" ? "high" : "medium",
    message: alert.message || "",
    actionLabel: "Xem giải thích",
  }));
}

function getFileKind(file) {
  return file?.name?.toLowerCase().endsWith(".csv") ? "CSV" : "Tài liệu";
}

function getFileKey(file) {
  return `${file.name}-${file.size}-${file.lastModified}`;
}

export default function useFlowController() {
  const [activeView, setActiveView] = useState("Upload");
  const [activeFrame, setActiveFrame] = useState(1);
  const [showToast, setShowToast] = useState(false);

  const [csvFile, setCsvFile] = useState(null);
  const [invoiceFile, setInvoiceFile] = useState(null);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [jobId, setJobId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [processingNotice, setProcessingNotice] = useState(null);

  const [extraction, setExtraction] = useState(null);
  const [taxResponse, setTaxResponse] = useState(null);
  const [explainResponse, setExplainResponse] = useState(null);

  const [ocrValue, setOcrValue] = useState("0");
  const [formValue, setFormValue] = useState("");
  const [issueDate, setIssueDate] = useState("");
  const pollRef = useRef(null);

  const hasSelectedFiles = selectedFiles.length > 0;

  const dashboardData = useMemo(() => {
    return taxResponse?.dashboard || {
      revenue: "0",
      tax: "0",
      alerts: "0",
      statusTone: "warning",
      statusText: "Chưa có dữ liệu",
    };
  }, [taxResponse]);

  const legalBasis = explainResponse?.legalBasis || [];
  const confirmationMessage = explainResponse?.confirmationMessage || "Hệ thống đã sẵn sàng giải thích.";
  const alerts = useMemo(() => toAlertUi(taxResponse?.alerts || []), [taxResponse]);

  const stopPolling = () => {
    if (pollRef.current) {
      window.clearTimeout(pollRef.current);
      pollRef.current = null;
    }
  };

  useEffect(() => () => stopPolling(), []);

  const wait = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));

  const updateFileStatus = (clientId, patch) => {
    setSelectedFiles((items) =>
      items.map((item) => (item.clientId === clientId ? { ...item, ...patch } : item))
    );
  };

  const applyPrimaryResult = (extractionData, taxData, explainData) => {
    setJobId(taxData?.job_id || extractionData?.job_id || "");
    setExtraction(extractionData);
    setTaxResponse(taxData);
    setExplainResponse(explainData);

    const ocrTotal = extractionData?.ocr_result?.total ?? 0;
    const formattedTotal = formatVnd(ocrTotal);
    setOcrValue(formattedTotal);
    setFormValue(formattedTotal);
    setIssueDate(extractionData?.ocr_result?.issue_date || "");
  };

  const pollFileJob = async (clientId, nextJobId) => {
    while (true) {
      const extractionData = await getExtraction(nextJobId);
      if (extractionData?.status !== "processing") {
        const [taxData, explainData] = await Promise.all([
          getTax(nextJobId),
          getExplain(nextJobId),
        ]);
        updateFileStatus(clientId, {
          status: "done",
          statusLabel: "Sẵn sàng",
          extraction: extractionData,
          tax: taxData,
          explain: explainData,
        });
        return { extractionData, taxData, explainData };
      }
      await wait(POLL_MS);
    }
  };

  const startProcessing = async () => {
    if (selectedFiles.length === 0) {
      setError("Cần chọn ít nhất một file CSV, PDF hoặc ảnh trước khi xử lý.");
      return;
    }

    setLoading(true);
    setError("");
    setExtraction(null);
    setTaxResponse(null);
    setExplainResponse(null);
    setActiveView("Upload");
    setActiveFrame(1);

    try {
      const filesToProcess = selectedFiles.filter(
        (item) => !["processing", "done"].includes(item.status)
      );

      if (filesToProcess.length === 0) {
        setError("Tất cả file đã được xử lý.");
        setLoading(false);
        return;
      }

      const csvItems = filesToProcess.filter((item) => item.type === "CSV");
      const documentItems = filesToProcess.filter((item) => item.type !== "CSV");
      const pairedCsvItem = csvItems[0];
      const pairedDocumentItem = documentItems[0];
      const pairedIds = new Set(
        [pairedCsvItem?.clientId, pairedDocumentItem?.clientId].filter(Boolean)
      );
      const remainingItems = filesToProcess.filter((item) => !pairedIds.has(item.clientId));

      const tasks = [];

      if (pairedCsvItem && pairedDocumentItem) {
        tasks.push((async () => {
          const pairedClientId = pairedCsvItem.clientId;
          const pairedPatch = { status: "processing", statusLabel: "Đang xử lý", error: "" };
          updateFileStatus(pairedCsvItem.clientId, pairedPatch);
          updateFileStatus(pairedDocumentItem.clientId, pairedPatch);

          const uploadData = await uploadFiles({
            csvFile: pairedCsvItem.file,
            invoiceFile: pairedDocumentItem.file,
          });

          updateFileStatus(pairedCsvItem.clientId, { jobId: uploadData.job_id });
          updateFileStatus(pairedDocumentItem.clientId, { jobId: uploadData.job_id });

          const result = await pollFileJob(pairedClientId, uploadData.job_id);
          updateFileStatus(pairedDocumentItem.clientId, {
            status: "done",
            statusLabel: "Sẵn sàng",
            extraction: result.extractionData,
            tax: result.taxData,
            explain: result.explainData,
          });
          return result;
        })());
      }

      tasks.push(
        ...remainingItems.map(async (item) => {
          updateFileStatus(item.clientId, { status: "processing", statusLabel: "Đang xử lý", error: "" });
          const uploadData = await uploadFile(item.file);
          updateFileStatus(item.clientId, { jobId: uploadData.job_id });
          return pollFileJob(item.clientId, uploadData.job_id);
        })
      );

      const results = await Promise.allSettled(tasks);

      const fulfilled = results
        .filter((result) => result.status === "fulfilled")
        .map((result) => result.value);
      const failedCount = results.filter((result) => result.status === "rejected").length;

      results.forEach((result, index) => {
        if (result.status === "rejected") {
          const item = filesToProcess[index];
          updateFileStatus(item.clientId, {
            status: "error",
            statusLabel: "Lỗi",
            error: result.reason?.message || "Xử lý thất bại.",
          });
        }
      });

      if (failedCount > 0) {
        setProcessingNotice({
          id: Date.now(),
          failedCount,
          totalCount: filesToProcess.length,
        });
      }

      const primary =
        fulfilled.find((item) => Number(item.extractionData?.ocr_result?.total || 0) > 0) ||
        fulfilled.find((item) => item.extractionData?.csv_result?.row_count > 0) ||
        fulfilled[0];
      if (primary) {
        applyPrimaryResult(primary.extractionData, primary.taxData, primary.explainData);
        setActiveView("Dashboard");
        setActiveFrame(4);
      } else {
        setError("Không có file nào xử lý thành công.");
      }
    } catch (err) {
      setError(err?.message || "Upload thất bại.");
      setProcessingNotice({
        id: Date.now(),
        failedCount: selectedFiles.length || 1,
        totalCount: selectedFiles.length || 1,
      });
      setActiveFrame(9);
    } finally {
      setLoading(false);
    }
  };

  const runCorrection = async () => {
    if (!jobId) return;

    setLoading(true);
    setError("");
    try {
      const payload = { total_amount: parseVnd(formValue) };
      if (issueDate) payload.issue_date = issueDate;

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
      setError(err?.message || "Tính lại thất bại.");
      setActiveFrame(9);
    } finally {
      setLoading(false);
    }
  };

  const navigate = (view) => {
    setActiveView(view);

    if (view === "Upload") {
      setActiveFrame(1);
      return;
    }
    if (view === "Process") {
      setActiveFrame(3);
      if (!jobId && hasSelectedFiles) void startProcessing();
      return;
    }
    if (view === "Dashboard") {
      setActiveFrame(4);
      return;
    }
    if (view === "Alerts") {
      setActiveView("Dashboard");
      setActiveFrame(5);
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
    if (view === "Recalculate") void runCorrection();
  };

  const setFrameMode = (frameId) => {
    const normalizedFrameId = frameId === 2 ? 1 : frameId;
    setActiveFrame(normalizedFrameId);
    switch (normalizedFrameId) {
      case 1:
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

  const addSelectedFiles = (files) => {
    const nextFiles = Array.from(files || []).filter(Boolean);
    if (nextFiles.length === 0) return;

    let addedItems = [];
    let duplicateNames = [];

    setSelectedFiles((items) => {
      const existingKeys = new Set(items.map((item) => item.fileKey));
      const nextKeys = new Set();

      addedItems = nextFiles.flatMap((file) => {
        const fileKey = getFileKey(file);
        if (existingKeys.has(fileKey) || nextKeys.has(fileKey)) {
          duplicateNames.push(file.name);
          return [];
        }
        nextKeys.add(fileKey);
        return [{
          clientId: `${fileKey}-${globalThis.crypto?.randomUUID?.() || Date.now()}`,
          fileKey,
          file,
          name: file.name,
          size: file.size,
          type: getFileKind(file),
          status: "selected",
          statusLabel: "Chờ xử lý",
          jobId: "",
          error: "",
        }];
      });

      return [...items, ...addedItems];
    });

    if (addedItems.length > 0) {
      const firstCsv = addedItems.find((item) => item.type === "CSV")?.file;
      const firstDocument = addedItems.find((item) => item.type !== "CSV")?.file;
      if (firstCsv) setCsvFile(firstCsv);
      if (firstDocument) setInvoiceFile(firstDocument);
    }

    setError(
      duplicateNames.length > 0
        ? `File đã được chọn rồi: ${[...new Set(duplicateNames)].join(", ")}`
        : ""
    );
    setActiveView("Upload");
    setActiveFrame(1);
  };

  const selectCsvFile = (file) => addSelectedFiles(file ? [file] : []);
  const selectInvoiceFile = (file) => addSelectedFiles(file ? [file] : []);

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
    selectedFiles,
    processingNotice,
    showToast,
    setFormValue,
    setIssueDate,
    navigate,
    setFrameMode,
    onSelectCsvFile: selectCsvFile,
    onSelectInvoiceFile: selectInvoiceFile,
    onSelectFiles: addSelectedFiles,
    onDismissProcessingNotice: () => setProcessingNotice(null),
    onStartProcessing: startProcessing,
    onRecalculate: runCorrection,
  };
}
