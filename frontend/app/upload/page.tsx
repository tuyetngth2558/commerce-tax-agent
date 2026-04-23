import PageShell from "@/components/layout/PageShell";
import UploadForm from "@/components/upload/UploadForm";

export default function UploadPage() {
  return (
    <PageShell
      title="Upload Workspace"
      subtitle="A Stitch-inspired intake screen for pairing settlement CSV data with invoice evidence before reconciliation."
    >
      <UploadForm />
    </PageShell>
  );
}
