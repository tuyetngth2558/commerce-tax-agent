export type ProcessUploadResponse = {
  status: string;
  financial_summary: {
    total_revenue: number;
    total_expenses: number;
    taxable_income: number;
    ocr_detail?: Record<string, any> | null;
    csv_detail?: Record<string, any> | null;
  };
  tax_calculations: Record<string, any>;
  worker_stats: Record<string, number>;
  trace?: Array<Record<string, any>> | null;
  alerts?: {
    hasMismatch: boolean;
    hasThresholdWarning: boolean;
    message?: string;
  };
};