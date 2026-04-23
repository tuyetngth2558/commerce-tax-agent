"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { processUpload } from "@/lib/api";
import { saveResult } from "@/lib/session";
import SelectedFilesCard from "./SelectedFilesCard";

type RecentFile = {
  name: string;
  type: string;
  date: string;
  status: "PROCESSED" | "FAILED" | "PENDING";
};

const mockRecentFiles: RecentFile[] = [
  {
    name: "Q3_Revenue_Ledger_Final.csv",
    type: "Transaction Log",
    date: "Oct 12, 2023",
    status: "PROCESSED",
  },
  {
    name: "Invoice_9921_Amazon.pdf",
    type: "Tax Invoice",
    date: "Oct 11, 2023",
    status: "FAILED",
  },
  {
    name: "Payroll_Export_Sept.xlsx",
    type: "Payroll Record",
    date: "Oct 09, 2023",
    status: "PENDING",
  },
];

export default function UploadForm() {
  const router = useRouter();

  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit() {
    setError("");

    if (!csvFile || !imageFile) {
      setError("Please select exactly 1 CSV file and 1 invoice image.");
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
    <div className="grid grid-cols-12 gap-8">
      <section className="col-span-12 lg:col-span-8">
        <div className="rounded-2xl border-2 border-dashed border-stone-300 bg-white p-10 text-center transition hover:border-[#1A4335]">
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100">
            <span className="text-3xl text-[#1A4335]">☁</span>
          </div>

          <h2 className="mb-2 text-2xl font-bold tracking-tight text-stone-900">
            Upload your files
          </h2>

          <p className="mx-auto mb-8 max-w-xl text-sm text-stone-500">
            Support for 1 settlement CSV and 1 high-resolution invoice image or PDF.
          </p>

          <div className="mx-auto grid max-w-2xl gap-5 text-left">
            <div>
              <label className="mb-2 block text-sm font-semibold text-stone-700">
                Settlement CSV
              </label>
              <input
                className="w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm outline-none focus:border-[#1A4335]"
                type="file"
                accept=".csv"
                onChange={(e) => setCsvFile(e.target.files?.[0] ?? null)}
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-stone-700">
                Invoice image / PDF
              </label>
              <input
                className="w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm outline-none focus:border-[#1A4335]"
                type="file"
                accept="image/*,.pdf"
                onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
              />
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={onSubmit}
              disabled={loading}
              className="rounded-xl bg-[#1A4335] px-8 py-3 text-sm font-bold text-white transition hover:shadow-lg hover:shadow-emerald-900/10 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Processing..." : "Browse Local Files"}
            </button>

            <span className="text-sm font-medium text-stone-300">OR</span>

            <button
              type="button"
              className="rounded-xl bg-stone-100 px-8 py-3 text-sm font-bold text-[#1A4335] transition hover:bg-stone-200"
            >
              Import from Drive
            </button>
          </div>

          {error ? (
            <div className="mx-auto mt-6 max-w-xl rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          ) : null}
        </div>

        <div className="mt-12">
          <div className="mb-6 flex items-center justify-between">
            <h3 className="text-lg font-bold tracking-tight text-stone-900">
              Recent Ledger Entries
            </h3>
            <button className="text-sm font-bold text-[#1A4335] hover:underline">
              View All History
            </button>
          </div>

          <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="bg-stone-50">
                  <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-wider text-stone-500">
                    Document Name
                  </th>
                  <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-wider text-stone-500">
                    Type
                  </th>
                  <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-wider text-stone-500">
                    Date Added
                  </th>
                  <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-wider text-stone-500">
                    Status
                  </th>
                  <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-wider text-stone-500">
                    Action
                  </th>
                </tr>
              </thead>

              <tbody>
                {mockRecentFiles.map((file) => (
                  <tr
                    key={file.name}
                    className="border-t border-stone-100 hover:bg-stone-50"
                  >
                    <td className="px-6 py-5 text-sm font-medium text-stone-900">
                      {file.name}
                    </td>
                    <td className="px-6 py-5 text-sm text-stone-500">{file.type}</td>
                    <td className="px-6 py-5 text-sm text-stone-500">{file.date}</td>
                    <td className="px-6 py-5">
                      <StatusBadge status={file.status} />
                    </td>
                    <td className="px-6 py-5">
                      <button className="rounded-lg p-2 text-stone-500 transition hover:bg-stone-100">
                        •••
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <aside className="col-span-12 space-y-8 lg:col-span-4">
        <div className="relative overflow-hidden rounded-2xl bg-[#1A4335] p-8 text-white shadow-xl shadow-emerald-900/10">
          <div className="relative z-10">
            <div className="mb-10 flex items-start justify-between">
              <div>
                <p className="mb-1 text-xs font-bold uppercase tracking-[0.18em] text-emerald-100">
                  Compliance Status
                </p>
                <h4 className="text-4xl font-black tracking-tight">94.2%</h4>
              </div>
              <span className="text-4xl opacity-50">✓</span>
            </div>

            <div className="space-y-4">
              <div className="h-1 w-full overflow-hidden rounded-full bg-white/20">
                <div className="h-full w-[94%] bg-emerald-100" />
              </div>

              <p className="text-xs leading-relaxed text-emerald-100">
                You are within the high-trust tier for the current fiscal quarter.
                3 minor discrepancies detected in payroll.
              </p>
            </div>
          </div>

          <div className="absolute -bottom-10 -right-10 h-40 w-40 rounded-full bg-white/5 blur-3xl" />
        </div>

        <div className="rounded-2xl bg-stone-100 p-8">
          <h4 className="mb-6 text-sm font-black uppercase tracking-[0.18em] text-stone-900">
            Upload Guidelines
          </h4>

          <ul className="space-y-5">
            <li className="flex items-start gap-3">
              <span className="mt-0.5 text-[#1A4335]">✓</span>
              <div>
                <p className="text-sm font-bold text-stone-900">OCR Optimization</p>
                <p className="mt-1 text-xs text-stone-500">
                  Ensure invoice images are clear and readable for accurate OCR extraction.
                </p>
              </div>
            </li>

            <li className="flex items-start gap-3">
              <span className="mt-0.5 text-[#1A4335]">✓</span>
              <div>
                <p className="text-sm font-bold text-stone-900">Data Mapping</p>
                <p className="mt-1 text-xs text-stone-500">
                  The system will map CSV headers into standard financial and tax fields.
                </p>
              </div>
            </li>

            <li className="flex items-start gap-3">
              <span className="mt-0.5 text-[#1A4335]">i</span>
              <div>
                <p className="text-sm font-bold text-stone-900">File Size Limit</p>
                <p className="mt-1 text-xs text-stone-500">
                  Keep each file under 50MB for reliable cloud processing.
                </p>
              </div>
            </li>
          </ul>
        </div>

        <SelectedFilesCard
          csvFileName={csvFile?.name}
          imageFileName={imageFile?.name}
        />
      </aside>
    </div>
  );
}

function StatusBadge({
  status,
}: {
  status: "PROCESSED" | "FAILED" | "PENDING";
}) {
  if (status === "PROCESSED") {
    return (
      <span className="inline-flex items-center rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-bold text-emerald-800">
        PROCESSED
      </span>
    );
  }

  if (status === "FAILED") {
    return (
      <span className="inline-flex items-center rounded-full bg-red-100 px-3 py-1 text-[11px] font-bold text-red-700">
        FAILED
      </span>
    );
  }

  return (
    <span className="inline-flex items-center rounded-full bg-amber-100 px-3 py-1 text-[11px] font-bold text-amber-800">
      PENDING
    </span>
  );
}