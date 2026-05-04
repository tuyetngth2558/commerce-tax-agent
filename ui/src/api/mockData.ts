/**
 * Dữ liệu giả khi VITE_USE_MOCK_API=true — chạy UI không cần FastAPI/Mongo.
 */
import type {
  AuditLogsResponse,
  AuthUser,
  DatabaseHealthResponse,
  ExtractionResponse,
  ExplainResponse,
  JobsListResponse,
  RegisterResponse,
  StoresResponse,
  TaxResponse,
  UploadResponse,
  YearEndSummaryResponse,
} from './types';

export const MOCK_USER_ID = '64a1b2c3d4e5f678901234ab';
export const MOCK_STORE_IDS = {
  shopee: '64a1b2c3d4e5f67890123401',
  tiktok: '64a1b2c3d4e5f67890123402',
};
export const MOCK_JOB_ID = 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';

const DEMO_USER: AuthUser = {
  id: MOCK_USER_ID,
  email: 'demo@scaify.local',
  full_name: 'Người dùng Demo',
  phone: '0900000000',
  role: 'user',
  status: 'active',
};

export function mockAuthLogin(): RegisterResponse {
  return { ...DEMO_USER };
}

export function mockAuthRegister(body: { email: string; full_name: string }): RegisterResponse {
  return {
    ...DEMO_USER,
    email: body.email || DEMO_USER.email,
    full_name: body.full_name || DEMO_USER.full_name,
  };
}

export function mockHealth(): { status: string; service?: string } {
  return { status: 'ok', service: 'mock' };
}

export function mockDbHealth(): DatabaseHealthResponse {
  return { status: 'ok', database: 'mock' };
}

export function mockJobs(): JobsListResponse {
  return {
    jobs: [
      {
        job_id: MOCK_JOB_ID,
        status: 'done',
        filename: 'shopee_settlement_demo.csv',
        file_kind: 'csv',
        user_id: MOCK_USER_ID,
        store_id: MOCK_STORE_IDS.shopee,
        store_name: 'Shop Shopee Demo',
        error: null,
      },
    ],
  };
}

export function mockStores(): StoresResponse {
  return {
    stores: [
      {
        id: MOCK_STORE_IDS.shopee,
        user_id: MOCK_USER_ID,
        store_name: 'Shop Shopee Demo',
        store_code: 'SP-DEMO-01',
        tax_code: '0123456789',
        business_type: 'individual',
        platform: { name: 'Shopee', code: 'shopee' },
        latest_period: '2026-03',
        latest_report: {
          net_revenue: 136_800_000,
          taxable_revenue: 136_800_000,
          payable_tax: 2_052_000,
        },
        created_at: new Date().toISOString(),
      },
      {
        id: MOCK_STORE_IDS.tiktok,
        user_id: MOCK_USER_ID,
        store_name: 'TikTok Shop Demo',
        store_code: 'TT-DEMO-01',
        tax_code: '0987654321',
        business_type: 'individual',
        platform: { name: 'TikTok Shop', code: 'tiktok' },
        latest_period: '2026-03',
        latest_report: {
          net_revenue: 98_500_000,
          taxable_revenue: 98_500_000,
          payable_tax: 1_477_500,
        },
        created_at: new Date().toISOString(),
      },
    ],
  };
}

export function mockYearEndSummary(): YearEndSummaryResponse {
  return {
    has_data: true,
    year: 2026,
    total_revenue: 1_410_000_000,
    deducted_tax_amount: 4_500_000,
    payable_tax: 21_150_000,
    completed_reports: 9,
    total_reports: 14,
    readiness_score: 64,
    checklist: [
      { title: 'Đã đối soát 9/12 kỳ', sub: 'Theo dữ liệu doanh thu đã tải lên', meta: 'Năm 2026', done: false },
      { title: 'Đã có ước tính thuế', sub: 'Đã có kết quả ước tính từ các kỳ đã xử lý', meta: 'Có dữ liệu', done: true },
      { title: 'Đã có chứng từ khấu trừ', sub: 'Đã có chứng từ khấu trừ được ghi nhận', meta: '2 chứng từ', done: true },
    ],
    latest_document: { document_number: '000602', issuer_name: 'Demo Lazada', tax_year: 2026 },
  };
}

export function mockAuditLogs(): AuditLogsResponse {
  return {
    audit_logs: [
      {
        id: 'mock-audit-1',
        action: 'upload_processed',
        entity_type: 'upload_job',
        actor_name: 'Demo',
        created_at: new Date().toISOString(),
        new_value: { job_id: MOCK_JOB_ID, store_id: MOCK_STORE_IDS.shopee },
      },
    ],
  };
}

export function mockExtraction(jobId: string): ExtractionResponse {
  return {
    job_id: jobId,
    status: 'done',
    csv_result: {
      data: {
        row_count: 12,
        records: [
          {
            seller_id: 'shop_demo',
            period: '2026-03',
            industry: 'goods',
            platform_name: 'Shopee',
            revenue_raw: 150_000_000,
            platform_fees: 10_000_000,
            refunds: 3_200_000,
          },
        ],
        summary: {
          revenue_raw: { sum: 150_000_000 },
          platform_fees: { sum: 10_000_000 },
          refunds: { sum: 3_200_000 },
        },
      },
    },
    ocr_result: {
      data: {
        document_no: '000602',
        issue_date: '2026-03-15',
        total: 18_800_000,
        revenue: 17_000_000,
        vat_tax: 1_200_000,
        pit_tax: 600_000,
        withholding_org_tax_code: '0313308000',
        document_type: 'Chứng từ khấu trừ thuế',
      },
    },
  };
}

export function mockTax(jobId: string): TaxResponse {
  const annual = 420_000_000;
  const pctTh = Math.min(100, Math.round((annual / 500_000_000) * 100));
  return {
    job_id: jobId,
    status: 'done',
    tax_result: {
      net_revenue: 136_800_000,
      annualized_revenue: annual,
      gtgt_due: 1_368_000,
      tncn_due: 684_000,
      total_tax_due: 2_052_000,
      tax_withheld_gtgt: 800_000,
      tax_withheld_tncn: 400_000,
    },
    dashboard: {
      risk_level: 'OK',
      pct_of_threshold: pctTh,
      alerts_count: 2,
    },
    alerts: [
      { level: 'CONFIRM', code: 'APPROACHING_THRESHOLD', message: 'Gần ngưỡng 500 triệu (demo).' },
    ],
  };
}

export function mockExplain(jobId: string): ExplainResponse {
  return {
    job_id: jobId,
    status: 'done',
    has_explanations: true,
    alert_explanations: [],
    legalBasis: ['Ngưỡng 500 triệu VND/năm (demo mock).'],
    confirmationMessage: null,
    dataTags: ['mock'],
    note: 'Dữ liệu giả — bật VITE_USE_MOCK_API.',
  };
}

export function mockUpload(): UploadResponse {
  return {
    job_id: MOCK_JOB_ID,
    status: 'accepted',
    message: 'Mock: job đã tạo (không chạy pipeline thật).',
    filename: 'demo.csv',
    file_kind: 'csv',
    user_id: MOCK_USER_ID,
    store_id: MOCK_STORE_IDS.shopee,
    store_name: 'Shop Shopee Demo',
  };
}
