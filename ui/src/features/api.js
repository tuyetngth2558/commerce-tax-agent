const API_BASE = window.SCAIFY_API_BASE || "/api";

async function parseJson(response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.detail || data?.message || "API request failed.");
  }
  return data;
}

export async function uploadFile(file) {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${API_BASE}/upload`, {
    method: "POST",
    body: formData,
  });
  return parseJson(response);
}

export async function uploadFiles({ csvFile, invoiceFile, file }) {
  if (file || (!csvFile && !invoiceFile)) {
    return uploadFile(file || csvFile || invoiceFile);
  }

  const formData = new FormData();
  if (csvFile) formData.append("csv_file", csvFile);
  if (invoiceFile) formData.append("invoice_file", invoiceFile);

  const response = await fetch(`${API_BASE}/upload`, {
    method: "POST",
    body: formData,
  });
  return parseJson(response);
}

export async function getExtraction(jobId) {
  const response = await fetch(`${API_BASE}/${jobId}/extraction`);
  return parseJson(response);
}

export async function getTax(jobId) {
  const response = await fetch(`${API_BASE}/${jobId}/tax`);
  return parseJson(response);
}

export async function getExplain(jobId) {
  const response = await fetch(`${API_BASE}/${jobId}/explain`);
  return parseJson(response);
}

export async function postCorrection(jobId, payload) {
  const response = await fetch(`${API_BASE}/${jobId}/correction`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return parseJson(response);
}

export async function deleteUploadedFile(jobId) {
  const response = await fetch(`${API_BASE}/upload/${jobId}`, {
    method: "DELETE",
  });
  return parseJson(response);
}

export async function exportReport(jobId) {
  const response = await fetch(`${API_BASE}/${jobId}/report`);
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data?.detail || data?.message || "Export report failed.");
  }

  const blob = await response.blob();
  const disposition = response.headers.get("Content-Disposition") || "";
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const filename = match?.[1] || `tax_report_${jobId}.csv`;
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
