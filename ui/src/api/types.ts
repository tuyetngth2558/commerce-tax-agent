export type JobStatus = 'processing' | 'done' | 'error';

export type JobSummary = {
  job_id: string;
  status: JobStatus;
  filename: string | null;
  file_kind: string | null;
  error: string | null;
};

export type JobsListResponse = {
  jobs: JobSummary[];
};

export type DatabaseHealthResponse = {
  status: string;
  database: string;
};

export type StoreSummary = {
  id: string;
  store_name: string | null;
  store_code: string | null;
  tax_code?: string | null;
  business_type?: string | null;
  platform: {
    id?: string | null;
    name?: string | null;
    code?: string | null;
  };
  latest_period?: string | null;
  latest_report?: Record<string, unknown> | null;
  created_at?: string | null;
  updated_at?: string | null;
};

export type StoresResponse = {
  stores: StoreSummary[];
};

export type CreateStorePayload = {
  user_id?: string | null;
  platform_code: string;
  platform_name: string;
  store_name: string;
  store_code: string;
  tax_code?: string | null;
  business_type: 'individual' | 'company';
};

export type StoreResponse = {
  store: StoreSummary;
};

export type AuditLogSummary = {
  id: string;
  actor_name?: string | null;
  actor_email?: string | null;
  action?: string | null;
  entity_type?: string | null;
  entity_id?: string | null;
  old_value?: Record<string, unknown> | null;
  new_value?: Record<string, unknown> | null;
  created_at?: string | null;
};

export type AuditLogsResponse = {
  audit_logs: AuditLogSummary[];
};

export type ComplianceSummaryResponse = {
  has_data: boolean;
  score: number | null;
  label: string | null;
  metrics: Array<{ label: string; value: number }>;
  latest_estimation: Record<string, unknown> | null;
  alerts_count: number;
};

export type YearEndSummaryResponse = {
  has_data: boolean;
  year: number | null;
  total_revenue: number;
  deducted_tax_amount: number;
  payable_tax: number;
  completed_reports: number;
  total_reports: number;
  readiness_score: number;
  checklist: Array<{
    title: string;
    sub: string;
    meta: string;
    done: boolean;
  }>;
  latest_document: Record<string, unknown> | null;
};

export type RegisterPayload = {
  email: string;
  password: string;
  full_name: string;
  phone?: string | null;
};

export type RegisterResponse = {
  id: string;
  email: string;
  full_name: string;
  phone?: string | null;
  role: string;
  status: string;
};

export type AuthUser = RegisterResponse;

export type LoginPayload = {
  identifier: string;
  password: string;
};

export type UploadResponse = {
  job_id: string;
  status: string;
  message: string;
  filename?: string | null;
  file_kind?: string | null;
};

export type ExtractionResponse = {
  job_id: string;
  status: string;
  csv_result?: Record<string, unknown> | null;
  ocr_result?: Record<string, unknown> | null;
};

export type AlertItem = {
  level: string;
  code: string;
  message: string;
};

export type TaxResponse = {
  job_id: string;
  status: string;
  tax_result?: Record<string, unknown> | null;
  dashboard?: Record<string, unknown> | null;
  alerts?: AlertItem[];
};

export type ExplanationItem = {
  code: string;
  level: string;
  message: string;
  conclusion: string;
  reason: string;
  data_used: Record<string, unknown>;
  recommended_action: string;
};

export type ExplainResponse = {
  job_id: string;
  status: string;
  has_explanations?: boolean;
  alert_explanations: ExplanationItem[];
  legalBasis: string[];
  confirmationMessage: string | null;
  dataTags: string[];
  note?: string | null;
};

export type CorrectionPayload = {
  revenue_raw?: number;
  platform_fees?: number;
  refunds?: number;
  industry?: string;
  period?: string;
  tax_withheld_gtgt?: number;
  tax_withheld_tncn?: number;
  total_amount?: number;
  issue_date?: string;
};

export type CorrectionResponse = {
  job_id: string;
  changed_fields: string[];
  tax_result: Record<string, unknown>;
  dashboard: Record<string, unknown>;
  alerts: AlertItem[];
  alert_explanations: ExplanationItem[];
  ocr_result: {
    total: number;
    issue_date: string;
    review_value: number;
  };
};

export type AuthUser = {
  id: string;
  full_name: string;
  email: string;
  phone?: string | null;
  role?: 'admin' | 'user' | string;
};

export type LoginPayload = {
  identifier: string;
  password: string;
};

export type RegisterPayload = {
  full_name: string;
  email: string;
  phone?: string | null;
  password: string;
};

export type StoreSummary = {
  id: string;
  user_id?: string | null;
  store_name: string;
  store_code: string;
  tax_code?: string | null;
  business_type?: 'individual' | 'company' | string;
  platform: {
    code?: string | null;
    name?: string | null;
  };
  latest_period?: string | null;
  latest_report?: {
    net_revenue?: number | null;
  } | null;
};

export type StoresResponse = {
  stores: StoreSummary[];
};

export type CreateStorePayload = {
  user_id?: string | null;
  platform_code: string;
  platform_name: string;
  store_name: string;
  store_code: string;
  tax_code?: string | null;
  business_type?: 'individual' | 'company' | string;
};

export type CreateStoreResponse = {
  message?: string;
  store: StoreSummary;
};

export type AuditLogSummary = {
  id: string;
  actor_name?: string | null;
  actor_email?: string | null;
  action?: string | null;
  entity_type?: string | null;
  entity_id?: string | null;
  old_value?: Record<string, unknown> | null;
  new_value?: Record<string, unknown> | null;
  created_at?: string | null;
};

export type AuditLogsResponse = {
  audit_logs: AuditLogSummary[];
};

export type ComplianceMetric = {
  label: string;
  value: number;
};

export type ComplianceSummaryResponse = {
  has_data: boolean;
  score: number;
  metrics: ComplianceMetric[];
};

export type YearEndChecklistItem = {
  title: string;
  sub: string;
  meta: string;
  done: boolean;
};

export type YearEndLatestDocument = {
  document_number?: string | null;
  pdf_url?: string | null;
};

export type YearEndSummaryResponse = {
  has_data: boolean;
  year?: number | null;
  total_revenue: number;
  deducted_tax_amount: number;
  completed_reports: number;
  total_reports: number;
  readiness_score: number;
  checklist: YearEndChecklistItem[];
  latest_document?: YearEndLatestDocument | null;
};
