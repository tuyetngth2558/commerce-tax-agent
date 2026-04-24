import type { ProcessUploadResponse } from "@/types/api";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://127.0.0.1:8000";

export async function processUpload(params: {
  csvFile?: File | null;
  imageFile?: File | null;
  includeTrace?: boolean;
}): Promise<ProcessUploadResponse> {
  const formData = new FormData();

  if (params.csvFile) formData.append("csv_file", params.csvFile);
  if (params.imageFile) formData.append("image_file", params.imageFile);
  formData.append("include_trace", String(!!params.includeTrace));

  const res = await fetch(`${API_BASE}/process-upload`, {
    method: "POST",
    body: formData,
  });

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.detail || "Processing failed");
  }

  return data;
}