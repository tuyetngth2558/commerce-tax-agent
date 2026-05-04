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
import {
  mockAuditLogs,
  mockAuthLogin,
  mockAuthRegister,
  mockDbHealth,
  mockExplain,
  mockExtraction,
  mockHealth,
  mockJobs,
  mockStores,
  mockTax,
  mockUpload,
  mockYearEndSummary,
} from './mockData';

function baseUrl(): string {
  const v = import.meta.env.VITE_API_BASE_URL as string | undefined;
  if (v && String(v).trim()) return String(v).replace(/\/$/, '');
  return '';
}

function useMockApi(): boolean {
  return String(import.meta.env.VITE_USE_MOCK_API || '').toLowerCase() === 'true';
}

function mockResponse<T>(path: string, init?: RequestInit): T | undefined {
  if (!useMockApi()) return undefined;
  const pathname = path.split('?')[0] || path;
  const method = (init?.method || 'GET').toUpperCase();

  if (method === 'POST' && pathname === '/api/auth/login') {
    try {
      const raw = init?.body;
      if (typeof raw === 'string') JSON.parse(raw) as LoginPayload;
    } catch {
      /* ignore */
    }
    return mockAuthLogin() as T;
  }
  if (method === 'POST' && pathname === '/api/auth/register') {
    let body: RegisterPayload = { email: '', password: '', full_name: '' };
    try {
      const raw = init?.body;
      if (typeof raw === 'string') body = { ...body, ...JSON.parse(raw) };
    } catch {
      /* ignore */
    }
    return mockAuthRegister(body) as T;
  }
  if (method === 'POST' && pathname === '/api/upload') {
    return mockUpload() as T;
  }
  if (method === 'POST' && pathname === '/api/stores') {
    try {
      const raw = init?.body;
      const body =
        typeof raw === 'string' ? (JSON.parse(raw) as CreateStorePayload) : ({} as CreateStorePayload);
      const sid = `64${Math.random().toString(16).slice(2, 22)}`;
      return {
        store: {
          id: sid,
          user_id: body.user_id ?? null,
          store_name: body.store_name,
          store_code: body.store_code,
          tax_code: body.tax_code ?? null,
          business_type: body.business_type,
          platform: { name: body.platform_name, code: body.platform_code },
          latest_period: null,
          latest_report: null,
          created_at: new Date().toISOString(),
        },
      } as T;
    } catch {
      return {
        store: {
          id: '64mocknewstore00001',
          store_name: 'Cửa hàng mới',
          store_code: 'NEW',
          platform: { name: 'Mock', code: 'mock' },
        },
      } as T;
    }
  }
  if (method === 'POST' && /\/api\/[^/]+\/correction$/.test(pathname)) {
    return {
      job_id: pathname.split('/')[2] || 'mock',
      changed_fields: [],
      tax_result: mockTax('mock').tax_result,
      dashboard: mockTax('mock').dashboard,
      alerts: mockTax('mock').alerts || [],
      alert_explanations: [],
      ocr_result: { total: 0, issue_date: 'N/A', review_value: 0 },
    } as T;
  }

  if (method !== 'GET') return undefined;

  if (pathname === '/api/health') return mockHealth() as T;
  if (pathname === '/api/db/health') return mockDbHealth() as T;
  if (pathname === '/api/jobs') return mockJobs() as T;
  if (pathname === '/api/stores') return mockStores() as T;
  if (pathname === '/api/compliance/summary') {
    return {
      has_data: false,
      score: null,
      label: null,
      metrics: [],
      latest_estimation: null,
      alerts_count: 0,
      total_revenue: 0,
      payable_tax: 0,
      deducted_tax_amount: 0,
      difference_amount: 0,
      trend: [],
    } as T;
  }
  if (pathname === '/api/year-end/summary') return mockYearEndSummary() as T;
  if (pathname === '/api/audit-logs') return mockAuditLogs() as T;

  const ex = /^\/api\/([^/]+)\/extraction$/.exec(pathname);
  if (ex) return mockExtraction(ex[1]) as T;
  const tx = /^\/api\/([^/]+)\/tax$/.exec(pathname);
  if (tx) return mockTax(tx[1]) as T;
  const exl = /^\/api\/([^/]+)\/explain$/.exec(pathname);
  if (exl) return mockExplain(exl[1]) as T;

  return undefined;
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const p = path.startsWith('/') ? path : `/${path}`;
  if (useMockApi()) {
    const method = (init?.method || 'GET').toUpperCase();
    if (method === 'DELETE' && p.startsWith('/api/upload/')) {
      return undefined as T;
    }
    const mocked = mockResponse<T>(p, init);
    if (mocked !== undefined) return mocked;
  }

  const url = `${baseUrl()}${p}`;
  const res = await fetch(url, {
    ...init,
    headers: {
      ...(init?.headers as Record<string, string>),
    },
  });
  const raw = await res.text();

  if (!res.ok) {
    let detail = res.statusText;
    try {
      const j = JSON.parse(raw) as { detail?: unknown };
      if (typeof j?.detail === 'string') detail = j.detail;
      else if (Array.isArray(j?.detail))
        detail = j.detail.map((x: { msg?: string }) => x.msg).join(', ');
    } catch {
      const t = raw.trim();
      if (t) detail = t.slice(0, 500);
    }
    throw new Error(detail || `HTTP ${res.status}`);
  }

  if (res.status === 204 || !raw.trim()) return undefined as T;
  return JSON.parse(raw) as T;
}

export async function getHealth(): Promise<{ status: string; service?: string }> {
  return apiFetch('/api/health');
}

export async function getDatabaseHealth(): Promise<DatabaseHealthResponse> {
  return apiFetch('/api/db/health');
}

export async function getJobs(userId?: string | null): Promise<JobsListResponse> {
  const query = userId ? `?user_id=${encodeURIComponent(userId)}` : '';
  return apiFetch(`/api/jobs${query}`);
}

export async function getStores(userId?: string | null): Promise<StoresResponse> {
  const query = userId ? `?user_id=${encodeURIComponent(userId)}` : '';
  return apiFetch(`/api/stores${query}`);
}

export async function createStore(body: CreateStorePayload): Promise<StoreResponse> {
  return apiFetch('/api/stores', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

export async function getAuditLogs(userId?: string | null): Promise<AuditLogsResponse> {
  const query = userId ? `?user_id=${encodeURIComponent(userId)}` : '';
  return apiFetch(`/api/audit-logs${query}`);
}

export function auditLogFileUrl(
  auditId: string,
  kind: 'csv' | 'invoice',
  userId?: string | null
): string {
  const b = baseUrl();
  const query = userId ? `?user_id=${encodeURIComponent(userId)}` : '';
  const p = `/api/audit-logs/${encodeURIComponent(auditId)}/file/${kind}${query}`;
  return b ? `${b}${p}` : p;
}

export async function getComplianceSummary(userId?: string | null): Promise<ComplianceSummaryResponse> {
  const query = userId ? `?user_id=${encodeURIComponent(userId)}` : '';
  return apiFetch(`/api/compliance/summary${query}`);
}

export async function getYearEndSummary(
  year?: number,
  userId?: string | null
): Promise<YearEndSummaryResponse> {
  const params = new URLSearchParams();
  if (typeof year === 'number') params.set('year', String(year));
  if (userId) params.set('user_id', userId);
  const query = params.toString() ? `?${params.toString()}` : '';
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

export async function uploadFile(
  file: File,
  meta: { userId?: string | null; storeId?: string | null } = {}
): Promise<UploadResponse> {
  const fd = new FormData();
  fd.append('file', file);
  if (meta.userId) fd.append('user_id', meta.userId);
  if (meta.storeId) fd.append('store_id', meta.storeId);
  return apiFetch('/api/upload', { method: 'POST', body: fd });
}

/** CSV settlement + chứng từ (đúng luồng V1); ít nhất một file. */
export async function uploadSettlementFiles(
  csv: File | null,
  invoice: File | null,
  meta: { userId?: string | null; storeId?: string | null } = {}
): Promise<UploadResponse> {
  if (!csv && !invoice) {
    throw new Error('Cần ít nhất file CSV hoặc chứng từ (ảnh/PDF).');
  }
  const fd = new FormData();
  if (csv) fd.append('csv_file', csv);
  if (invoice) fd.append('invoice_file', invoice);
  if (meta.userId) fd.append('user_id', meta.userId);
  if (meta.storeId) fd.append('store_id', meta.storeId);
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
