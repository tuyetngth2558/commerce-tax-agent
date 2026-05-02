import type {
  AuditLogsResponse,
  ComplianceSummaryResponse,
  CorrectionPayload,
  CorrectionResponse,
  CreateStorePayload,
  DatabaseHealthResponse,
  ExtractionResponse,
  ExplainResponse,
  JobsListResponse,
  LoginPayload,
  RegisterPayload,
  RegisterResponse,
  StoreResponse,
  StoresResponse,
  TaxResponse,
  UploadResponse,
  YearEndSummaryResponse,
} from './types';

function baseUrl(): string {
  const v = import.meta.env.VITE_API_BASE_URL as string | undefined;
  if (v && String(v).trim()) return String(v).replace(/\/$/, '');
  return '';
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${baseUrl()}${path.startsWith('/') ? path : `/${path}`}`;
  const res = await fetch(url, {
    ...init,
    headers: {
      ...(init?.headers as Record<string, string>),
    },
  });
  if (!res.ok) {
    let detail = res.statusText;
    try {
      const j = await res.json();
      if (typeof j?.detail === 'string') detail = j.detail;
      else if (Array.isArray(j?.detail))
        detail = j.detail.map((x: { msg?: string }) => x.msg).join(', ');
    } catch {
      /* ignore */
    }
    throw new Error(detail || `HTTP ${res.status}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export async function getHealth(): Promise<{ status: string; service?: string }> {
  return apiFetch('/api/health');
}

export async function getDatabaseHealth(): Promise<DatabaseHealthResponse> {
  return apiFetch('/api/db/health');
}

export async function getJobs(): Promise<JobsListResponse> {
  return apiFetch('/api/jobs');
}

export async function getStores(): Promise<StoresResponse> {
  return apiFetch('/api/stores');
}

export async function createStore(body: CreateStorePayload): Promise<StoreResponse> {
  return apiFetch('/api/stores', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

export async function getAuditLogs(): Promise<AuditLogsResponse> {
  return apiFetch('/api/audit-logs');
}

export async function getComplianceSummary(): Promise<ComplianceSummaryResponse> {
  return apiFetch('/api/compliance/summary');
}

export async function getYearEndSummary(year?: number): Promise<YearEndSummaryResponse> {
  const query = typeof year === 'number' ? `?year=${encodeURIComponent(year)}` : '';
  return apiFetch(`/api/year-end/summary${query}`);
}

export async function registerUser(body: RegisterPayload): Promise<RegisterResponse> {
  return apiFetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

export async function loginUser(body: LoginPayload): Promise<RegisterResponse> {
  return apiFetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

export async function uploadFile(file: File): Promise<UploadResponse> {
  const fd = new FormData();
  fd.append('file', file);
  return apiFetch('/api/upload', { method: 'POST', body: fd });
}

/** CSV settlement + chứng từ (đúng luồng V1); ít nhất một file. */
export async function uploadSettlementFiles(
  csv: File | null,
  invoice: File | null
): Promise<UploadResponse> {
  if (!csv && !invoice) {
    throw new Error('Cần ít nhất file CSV hoặc chứng từ (ảnh/PDF).');
  }
  const fd = new FormData();
  if (csv) fd.append('csv_file', csv);
  if (invoice) fd.append('invoice_file', invoice);
  return apiFetch('/api/upload', { method: 'POST', body: fd });
}

export async function getExtraction(jobId: string): Promise<ExtractionResponse> {
  return apiFetch(`/api/${encodeURIComponent(jobId)}/extraction`);
}

export async function getTax(jobId: string): Promise<TaxResponse> {
  return apiFetch(`/api/${encodeURIComponent(jobId)}/tax`);
}

export async function getExplain(jobId: string): Promise<ExplainResponse> {
  return apiFetch(`/api/${encodeURIComponent(jobId)}/explain`);
}

export async function postCorrection(
  jobId: string,
  body: CorrectionPayload
): Promise<CorrectionResponse> {
  return apiFetch(`/api/${encodeURIComponent(jobId)}/correction`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

export function reportDownloadUrl(jobId: string): string {
  const b = baseUrl();
  const p = `/api/${encodeURIComponent(jobId)}/report`;
  return b ? `${b}${p}` : p;
}

export async function deleteJob(jobId: string): Promise<void> {
  await apiFetch(`/api/upload/${encodeURIComponent(jobId)}`, { method: 'DELETE' });
}

/** Chờ trích xuất xong (hoặc lỗi pipeline). */
export async function waitForExtraction(
  jobId: string,
  options?: { intervalMs?: number; maxAttempts?: number }
): Promise<ExtractionResponse> {
  const intervalMs = options?.intervalMs ?? 2000;
  const maxAttempts = options?.maxAttempts ?? 120;
  for (let i = 0; i < maxAttempts; i++) {
    const ex = await getExtraction(jobId);
    if (ex.status !== 'processing') return ex;
    await new Promise((r) => setTimeout(r, intervalMs));
  }
  throw new Error('Hết thời gian chờ xử lý trích xuất.');
}

export async function loginUser(payload: LoginPayload): Promise<AuthUser> {
  return apiFetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export async function registerUser(payload: RegisterPayload): Promise<AuthUser> {
  return apiFetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export async function getStores(): Promise<StoresResponse> {
  return apiFetch('/api/stores');
}

export async function createStore(payload: CreateStorePayload): Promise<CreateStoreResponse> {
  return apiFetch('/api/stores', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export async function getAuditLogs(): Promise<AuditLogsResponse> {
  return apiFetch('/api/audit-logs');
}

export async function getComplianceSummary(): Promise<ComplianceSummaryResponse> {
  return apiFetch('/api/compliance/summary');
}

export async function getYearEndSummary(): Promise<YearEndSummaryResponse> {
  return apiFetch('/api/year-end/summary');
}
