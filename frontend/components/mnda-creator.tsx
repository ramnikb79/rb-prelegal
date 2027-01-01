"use client";

import { useEffect, useMemo, useState } from "react";
import MndaChat from "@/components/mnda-chat";
import MndaForm from "@/components/mnda-form";
import MndaPreview from "@/components/mnda-preview";
import { Panel, buttonBase } from "@/components/ui";
import { fetchCatalog, fetchTemplate, sendChat, type CatalogEntry } from "@/lib/api";
import {
  GREETING,
  applyFields,
  changedFields,
  type AiFields,
  type ChatMessage,
} from "@/lib/chat";
import {
  buildMndaMarkdown,
  emptyMndaValues,
  mndaFileName,
  validateMnda,
  type MndaFormValues,
} from "@/lib/mnda";
import { saveBlob } from "@/lib/save-blob";

const MNDA_SLUG = "mutual-nda";

type DownloadFormat = "md" | "pdf";

export default function MndaCreator() {
  const [values, setValues] = useState<MndaFormValues>(emptyMndaValues);
  const [showErrors, setShowErrors] = useState(false);
  const [standardTerms, setStandardTerms] = useState<string | null>(null);
  const [catalog, setCatalog] = useState<CatalogEntry[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: "assistant", content: GREETING },
  ]);
  // What the conversation has actually settled. Kept apart from `values` so the
  // form's starting defaults are not mistaken for answers the user has given.
  const [settled, setSettled] = useState<AiFields>({});
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([fetchTemplate(MNDA_SLUG), fetchCatalog()])
      .then(([template, entries]) => {
        setStandardTerms(template.markdown);
        setCatalog(entries);
      })
      .catch((error: Error) => setLoadError(error.message));
  }, []);

  const errors = useMemo(() => validateMnda(values), [values]);
  const isValid = Object.keys(errors).length === 0;
  const markdown = useMemo(
    () => (standardTerms === null ? "" : buildMndaMarkdown(values, standardTerms)),
    [values, standardTerms],
  );

  const send = async (message: string) => {
    const history: ChatMessage[] = [...messages, { role: "user", content: message }];
    setMessages(history);
    setSending(true);
    setChatError(null);
    try {
      const { reply, fields } = await sendChat(history, settled);
      setMessages([...history, { role: "assistant", content: reply }]);
      setSettled((known) => ({ ...known, ...fields }));
      setValues((current) => applyFields(current, fields));
    } catch {
      setChatError("The assistant could not be reached.");
    } finally {
      setSending(false);
    }
  };

  /** A hand edit counts as an answer, so the assistant stops asking about it. */
  const editFields = (next: MndaFormValues) => {
    setSettled((known) => ({ ...known, ...changedFields(values, next) }));
    setValues(next);
  };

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
    <div className="flex h-dvh flex-col">
      <AppBar
        catalog={catalog}
        status={
          standardTerms === null ? null : (
            <CompletionBadge isValid={isValid} count={Object.keys(errors).length} />
          )
        }
        onDownload={download}
        disabled={standardTerms === null}
      />

      {loadError ? (
        <LoadError message={loadError} />
      ) : standardTerms === null ? (
        <Loading />
      ) : (
        <main className="grid min-h-0 flex-1 gap-5 p-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <Panel
            title="AI assistant"
            subtitle="Describe your agreement and it fills the document"
            scroll={false}
          >
            <div className="flex h-full min-h-0 flex-col">
              <div className="min-h-0 flex-1">
                <MndaChat
                  messages={messages}
                  sending={sending}
                  error={chatError}
                  onSend={send}
                />
              </div>
              <FieldsDrawer outstanding={Object.keys(errors).length}>
                <MndaForm
                  values={values}
                  errors={showErrors ? errors : {}}
                  onChange={editFields}
                />
              </FieldsDrawer>
            </div>
          </Panel>
          <Panel title="Live preview" subtitle="Updates as the assistant fills it in">
            <MndaPreview markdown={markdown} />
          </Panel>
        </main>
      )}
    </div>
  );
}

/**
 * The form, tucked under the conversation.
 *
 * The assistant is the way in, but it is a small free model and it does get
 * things wrong, so every field stays visible and editable by hand.
 */
function FieldsDrawer({
  outstanding,
  children,
}: {
  outstanding: number;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="shrink-0 border-t border-slate-200">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="flex w-full items-center justify-between px-5 py-3 text-left text-sm font-semibold text-navy transition hover:bg-slate-50"
      >
        <span className="flex items-center gap-2">
          <Chevron open={open} />
          Review fields
        </span>
        <span className={`text-xs font-medium ${outstanding ? "text-gold" : "text-muted"}`}>
          {outstanding
            ? `${outstanding} still to fill`
            : "All filled in"}
        </span>
      </button>
      {open && <div className="max-h-[45vh] overflow-y-auto border-t border-slate-200">{children}</div>}
    </div>
  );
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`size-4 transition-transform ${open ? "rotate-90" : ""}`}
    >
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}

function AppBar({
  catalog,
  status,
  onDownload,
  disabled,
}: {
  catalog: CatalogEntry[];
  status: React.ReactNode;
  onDownload: (format: DownloadFormat) => void;
  disabled: boolean;
}) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4 bg-navy px-5 py-3 text-white">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-lg bg-gold font-bold text-navy">
            P
          </span>
          <span className="text-lg font-semibold tracking-tight">Prelegal</span>
        </div>
        <DocumentTypeBadge catalog={catalog} />
      </div>

      <div className="flex items-center gap-3">
        {status}
        <button
          type="button"
          disabled={disabled}
          onClick={() => onDownload("md")}
          className={`${buttonBase} border border-white/30 text-white hover:bg-white/10 focus-visible:ring-white`}
        >
          <DownloadIcon /> Markdown
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onDownload("pdf")}
          className={`${buttonBase} bg-plum text-white hover:brightness-110 focus-visible:ring-white`}
        >
          <DownloadIcon /> PDF
        </button>
      </div>
    </header>
  );
}

/**
 * The document type being drafted, from /api/catalog. There is no picker yet
 * because the Mutual NDA is the only type with an editor; RBPL-6 adds the rest.
 */
function DocumentTypeBadge({ catalog }: { catalog: CatalogEntry[] }) {
  const current = catalog.find((entry) => entry.slug === MNDA_SLUG);
  if (!current) return null;
  const upcoming = catalog.length - 1;
  return (
    <div className="flex items-baseline gap-2 rounded-lg border border-white/20 bg-white/10 px-3 py-1.5">
      <span className="text-sm font-medium">{current.name}</span>
      {upcoming > 0 && (
        <span className="text-xs text-white/60">+{upcoming} more coming soon</span>
      )}
    </div>
  );
}

function CompletionBadge({ isValid, count }: { isValid: boolean; count: number }) {
  if (isValid) {
    return (
      <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white">
        Ready to download
      </span>
    );
  }
  return (
    <span className="rounded-full bg-gold/20 px-3 py-1 text-xs font-medium text-gold">
      {count} field{count === 1 ? "" : "s"} to complete
    </span>
  );
}

function Loading() {
  return (
    <div className="grid flex-1 place-items-center text-sm text-muted">
      Loading the Mutual NDA template…
    </div>
  );
}

function LoadError({ message }: { message: string }) {
  return (
    <div className="grid flex-1 place-items-center p-6">
      <div className="max-w-md rounded-xl border border-red-200 bg-red-50 p-6 text-center">
        <p className="font-semibold text-red-800">Could not reach the Prelegal API</p>
        <p className="mt-1 text-sm text-red-700">{message}</p>
        <p className="mt-3 text-xs text-red-600">
          Start the backend with the start script for your platform, then reload.
        </p>
      </div>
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
