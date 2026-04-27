"use client";

import { useRef } from "react";

type PendingFile = {
  file: File | null;
  label: string;
  accept: string;
  helper: string;
};

export default function UploadDropzone({
  csvFile,
  imageFile,
  disabled,
  onCsvChange,
  onImageChange,
  onDropFiles,
}: {
  csvFile: File | null;
  imageFile: File | null;
  disabled?: boolean;
  onCsvChange: (file: File | null) => void;
  onImageChange: (file: File | null) => void;
  onDropFiles: (files: FileList | null) => void;
}) {
  const csvInputRef = useRef<HTMLInputElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <section className="rounded-[32px] border border-[color:var(--outline)] bg-[color:var(--surface)] p-6 shadow-[0_20px_50px_rgba(18,60,49,0.08)]">
      <div
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          onDropFiles(event.dataTransfer.files);
        }}
        className="rounded-[28px] border border-dashed border-[color:var(--outline-strong)] bg-[linear-gradient(180deg,_rgba(244,247,243,0.9),_rgba(255,255,255,0.95))] p-6"
      >
        <div className="flex flex-col gap-5 border-b border-[color:var(--outline)] pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-2">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[color:var(--primary)] text-lg font-semibold text-white">
              UP
            </span>
            <div>
              <h3 className="text-2xl font-semibold tracking-[-0.04em] text-[color:var(--text)]">
                Drop files or route them into the right slot
              </h3>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-[color:var(--muted)]">
                If you drag both files together, we auto-sort them by extension.
                CSV is matched into settlement data, while image and PDF assets
                go into invoice evidence.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              csvInputRef.current?.click();
              imageInputRef.current?.click();
            }}
            disabled={disabled}
            className="rounded-full border border-[color:var(--outline)] bg-white px-5 py-3 text-sm font-semibold text-[color:var(--text)] transition hover:border-[color:var(--primary)] hover:text-[color:var(--primary)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            Choose files manually
          </button>
        </div>

        <div className="mt-6 grid gap-4 xl:grid-cols-2">
          <SlotCard
            title="Settlement CSV"
            subtitle="Accepted: .csv"
            pendingFile={{
              file: csvFile,
              label: "Pick settlement CSV",
              accept: ".csv",
              helper: "Mapped into transaction and tax fields.",
            }}
            disabled={disabled}
            inputRef={csvInputRef}
            onChange={onCsvChange}
          />

          <SlotCard
            title="Invoice image or PDF"
            subtitle="Accepted: image/*, .pdf"
            pendingFile={{
              file: imageFile,
              label: "Pick invoice evidence",
              accept: "image/*,.pdf",
              helper: "Used for OCR and source verification.",
            }}
            disabled={disabled}
            inputRef={imageInputRef}
            onChange={onImageChange}
          />
        </div>
      </div>
    </section>
  );
}

function SlotCard({
  title,
  subtitle,
  pendingFile,
  disabled,
  inputRef,
  onChange,
}: {
  title: string;
  subtitle: string;
  pendingFile: PendingFile;
  disabled?: boolean;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onChange: (file: File | null) => void;
}) {
  return (
    <div className="rounded-[24px] border border-[color:var(--outline)] bg-white p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h4 className="text-base font-semibold text-[color:var(--text)]">{title}</h4>
          <p className="mt-1 text-sm text-[color:var(--muted)]">{subtitle}</p>
        </div>
        <span className="rounded-full bg-[color:var(--surface-low)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[color:var(--muted)]">
          {pendingFile.file ? "Ready" : "Waiting"}
        </span>
      </div>

      <div className="mt-5 rounded-[20px] bg-[color:var(--surface-low)] p-4">
        <p className="text-sm font-medium text-[color:var(--text)]">
          {pendingFile.file?.name ?? "No file selected"}
        </p>
        <p className="mt-2 text-sm leading-6 text-[color:var(--muted)]">
          {pendingFile.file
            ? `${formatFileSize(pendingFile.file.size)} ready to upload.`
            : pendingFile.helper}
        </p>
      </div>

      <input
        ref={inputRef}
        hidden
        type="file"
        accept={pendingFile.accept}
        onChange={(event) => onChange(event.target.files?.[0] ?? null)}
      />

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={disabled}
        className="mt-5 rounded-full bg-[color:var(--primary)] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[color:var(--primary-deep)] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pendingFile.label}
      </button>
    </div>
  );
}

function formatFileSize(size: number) {
  if (size < 1024 * 1024) {
    return `${Math.max(1, Math.round(size / 1024))} KB`;
  }

  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}
