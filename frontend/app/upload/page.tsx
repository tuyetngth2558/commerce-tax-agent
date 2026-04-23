import PageShell from "@/components/layout/PageShell";
import UploadForm from "@/components/upload/UploadForm";

export default function UploadPage() {
  return (
    <PageShell
      title="Upload Tax Data"
      subtitle="Upload your financial data to get insights and tax calculations."
    >
      <UploadForm />
    </PageShell>
  );
}