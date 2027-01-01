"use client";

import { useMemo, useState, type ReactNode } from "react";
import MndaForm from "@/components/mnda-form";
import MndaPreview from "@/components/mnda-preview";
import {
  buildMndaMarkdown,
  emptyMndaValues,
  mndaFileName,
  validateMnda,
  type MndaFormValues,
} from "@/lib/mnda";
import { saveBlob } from "@/lib/save-blob";

type Props = {
  standardTerms: string;
};

type DownloadFormat = "md" | "pdf";

function Panel({
  title,
  subtitle,
  children,
  className = "",
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`flex min-h-0 flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm ${className}`}>
      <header className="border-b border-zinc-200 px-6 py-4">
        <h2 className="text-base font-semibold text-zinc-900">{title}</h2>
        <p className="text-sm text-zinc-500">{subtitle}</p>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6">{children}</div>
    </section>
  );
}

const buttonBase =
  "inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2";

export default function MndaCreator({ standardTerms }: Props) {
  const [values, setValues] = useState<MndaFormValues>(emptyMndaValues);
  const [showErrors, setShowErrors] = useState(false);

  const errors = useMemo(() => validateMnda(values), [values]);
  const isValid = Object.keys(errors).length === 0;
  const markdown = useMemo(() => buildMndaMarkdown(values, standardTerms), [values, standardTerms]);

  const download = async (format: DownloadFormat) => {
    if (!isValid) {
      setShowErrors(true);
      return;
    }
    if (format === "md") {
      saveBlob(
        new Blob([markdown], { type: "text/markdown;charset=utf-8" }),
        mndaFileName(values, "md"),
      );
      return;
    }
    // Loaded on demand so the PDF library stays out of the initial page bundle.
    const { markdownToPdf } = await import("@/lib/markdown-pdf");
    saveBlob(markdownToPdf(markdown).output("blob"), mndaFileName(values, "pdf"));
  };

  return (
    <div className="flex h-dvh flex-col bg-zinc-100">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200 bg-white px-6 py-4">
        <div>
          <h1 className="text-lg font-semibold text-zinc-900">Mutual NDA Creator</h1>
          <p className="text-sm text-zinc-500">Create a professional NDA in minutes</p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => download("md")}
              className={`${buttonBase} border border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-50`}
            >
              <DownloadIcon /> Markdown
            </button>
            <button
              type="button"
              onClick={() => download("pdf")}
              className={`${buttonBase} bg-blue-600 text-white hover:bg-blue-700`}
            >
              <DownloadIcon /> PDF
            </button>
          </div>
          {showErrors && !isValid && (
            <p className="text-xs text-red-600">Fix the highlighted fields to download.</p>
          )}
        </div>
      </header>

      <main className="grid min-h-0 flex-1 gap-6 p-6 lg:grid-cols-2">
        <Panel title="Enter Agreement Details" subtitle="Fill in the form to generate your NDA">
          <MndaForm
            values={values}
            errors={showErrors ? errors : {}}
            onChange={setValues}
          />
        </Panel>
        <Panel title="Document Preview" subtitle="Live preview updates as you type">
          <MndaPreview markdown={markdown} />
        </Panel>
      </main>
    </div>
  );
}

function DownloadIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-4"
    >
      <path d="M12 3v12m0 0-4-4m4 4 4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
    </svg>
  );
}
