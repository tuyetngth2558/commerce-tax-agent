"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { processUpload } from "@/lib/api";
import { saveResult } from "@/lib/session";
import RecentUploadsTable from "./RecentUploadsTable";
import SelectedFilesCard from "./SelectedFilesCard";
import UploadChecklist from "./UploadChecklist";
import UploadDropzone from "./UploadDropzone";
import UploadHeroCard from "./UploadHeroCard";

export default function UploadForm() {
  const router = useRouter();
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function assignDroppedFiles(files: FileList | null) {
    if (!files?.length) return;

    const droppedFiles = Array.from(files);
    const nextCsv =
      droppedFiles.find((file) => file.name.toLowerCase().endsWith(".csv")) ?? null;
    const nextImage =
      droppedFiles.find((file) => {
        const lower = file.name.toLowerCase();
        return (
          lower.endsWith(".pdf") ||
          lower.endsWith(".png") ||
          lower.endsWith(".jpg") ||
          lower.endsWith(".jpeg") ||
          lower.endsWith(".webp")
        );
      }) ?? null;

    setCsvFile((current) => nextCsv ?? current);
    setImageFile((current) => nextImage ?? current);
  }

  async function onSubmit() {
    setError("");

    if (!csvFile || !imageFile) {
      setError("Please select exactly 1 CSV file and 1 invoice image or PDF.");
      return;
    }

    try {
      setLoading(true);
      const result = await processUpload({
        csvFile,
        imageFile,
        includeTrace: true,
      });

      saveResult(result);
      router.push("/review");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unexpected error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <UploadHeroCard />

      <div className="grid gap-6 xl:grid-cols-[1.3fr_0.7fr]">
        <div className="space-y-6">
          <UploadDropzone
            csvFile={csvFile}
            imageFile={imageFile}
            disabled={loading}
            onCsvChange={setCsvFile}
            onImageChange={setImageFile}
            onDropFiles={assignDroppedFiles}
          />
          <RecentUploadsTable />
        </div>

        <aside className="space-y-6">
          <SelectedFilesCard csvFile={csvFile} imageFile={imageFile} />
          <UploadChecklist />

          <section className="rounded-[28px] border border-[color:var(--outline)] bg-[color:var(--surface)] p-6 shadow-[0_16px_36px_rgba(18,60,49,0.07)]">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[color:var(--muted)]">
                Submit bundle
              </p>
              <h3 className="text-xl font-semibold tracking-[-0.03em] text-[color:var(--text)]">
                Ready for processing
              </h3>
              <p className="text-sm leading-6 text-[color:var(--muted)]">
                We keep the original upload flow intact, then move the user into
                the review screen once the API responds.
              </p>
            </div>

            {error ? (
              <div className="mt-5 rounded-[20px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            ) : null}

            <button
              type="button"
              onClick={onSubmit}
              disabled={loading}
              className="mt-6 w-full rounded-full bg-[color:var(--primary)] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[color:var(--primary-deep)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Processing upload..." : "Upload and open review"}
            </button>
          </section>
        </aside>
      </div>
    </div>
  );
}
