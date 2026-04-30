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
