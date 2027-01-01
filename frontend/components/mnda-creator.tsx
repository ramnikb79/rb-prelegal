"use client";

import { useMemo, useState, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  buildMndaMarkdown,
  emptyMndaValues,
  validateMnda,
  type MndaFormValues,
  type PartyInfo,
} from "@/lib/mnda";

type Props = {
  standardTerms: string;
};

const inputClass =
  "w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100";

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="font-medium text-zinc-700 dark:text-zinc-300">{label}</span>
      {children}
      {error && <span className="text-xs text-red-600">{error}</span>}
    </label>
  );
}

function PartyFields({
  prefix,
  heading,
  party,
  errors,
  onChange,
}: {
  prefix: "party1" | "party2";
  heading: string;
  party: PartyInfo;
  errors: Record<string, string | undefined>;
  onChange: (party: PartyInfo) => void;
}) {
  const set = (key: keyof PartyInfo) => (value: string) =>
    onChange({ ...party, [key]: value });

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-1 text-base font-semibold">{heading}</legend>
      <Field label="Name" error={errors[`${prefix}.name`]}>
        <input
          className={inputClass}
          value={party.name}
          onChange={(e) => set("name")(e.target.value)}
        />
      </Field>
      <Field label="Title">
        <input
          className={inputClass}
          value={party.title}
          onChange={(e) => set("title")(e.target.value)}
        />
      </Field>
      <Field label="Company" error={errors[`${prefix}.company`]}>
        <input
          className={inputClass}
          value={party.company}
          onChange={(e) => set("company")(e.target.value)}
        />
      </Field>
      <Field label="Notice address (email or postal)" error={errors[`${prefix}.noticeAddress`]}>
        <input
          className={inputClass}
          value={party.noticeAddress}
          onChange={(e) => set("noticeAddress")(e.target.value)}
        />
      </Field>
    </fieldset>
  );
}

/** Turns a party name pair into a safe download file name. */
function downloadName(values: MndaFormValues): string {
  const slug = (s: string) =>
    s.trim().replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "") || "party";
  return `Mutual-NDA-${slug(values.party1.name)}-${slug(values.party2.name)}.md`;
}

export default function MndaCreator({ standardTerms }: Props) {
  const [values, setValues] = useState<MndaFormValues>(emptyMndaValues);
  const [showErrors, setShowErrors] = useState(false);

  const errors = useMemo(() => validateMnda(values), [values]);
  const isValid = Object.keys(errors).length === 0;
  const markdown = useMemo(
    () => buildMndaMarkdown(values, standardTerms),
    [values, standardTerms],
  );

  const update = <K extends keyof MndaFormValues>(key: K, value: MndaFormValues[K]) =>
    setValues((prev) => ({ ...prev, [key]: value }));

  const download = () => {
    if (!isValid) {
      setShowErrors(true);
      return;
    }
    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = downloadName(values);
    a.click();
    URL.revokeObjectURL(url);
  };

  const visibleErrors = showErrors ? errors : {};

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-8 px-6 py-10 lg:grid-cols-[minmax(0,420px)_1fr]">
      <form
        className="flex flex-col gap-6"
        onSubmit={(e) => {
          e.preventDefault();
          download();
        }}
        noValidate
      >
        <div>
          <h1 className="text-2xl font-semibold">Mutual NDA creator</h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Fill in the details and the NDA updates as you type. Download it when complete.
          </p>
        </div>

        <PartyFields
          prefix="party1"
          heading="Party 1"
          party={values.party1}
          errors={visibleErrors}
          onChange={(p) => update("party1", p)}
        />
        <PartyFields
          prefix="party2"
          heading="Party 2"
          party={values.party2}
          errors={visibleErrors}
          onChange={(p) => update("party2", p)}
        />

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-1 text-base font-semibold">Agreement terms</legend>
          <Field label="Purpose" error={visibleErrors.purpose}>
            <textarea
              className={inputClass}
              rows={3}
              value={values.purpose}
              onChange={(e) => update("purpose", e.target.value)}
            />
          </Field>
          <Field label="Effective date" error={visibleErrors.effectiveDate}>
            <input
              type="date"
              className={inputClass}
              value={values.effectiveDate}
              onChange={(e) => update("effectiveDate", e.target.value)}
            />
          </Field>
          <Field label="MNDA term" error={visibleErrors.termYears}>
            <select
              className={inputClass}
              value={values.termYears === null ? "until-terminated" : String(values.termYears)}
              onChange={(e) =>
                update(
                  "termYears",
                  e.target.value === "until-terminated" ? null : Number(e.target.value),
                )
              }
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  Expires {n} year{n === 1 ? "" : "s"} from the Effective Date
                </option>
              ))}
              <option value="until-terminated">Continues until terminated</option>
            </select>
          </Field>
          <Field label="Term of confidentiality" error={visibleErrors.confidentialityYears}>
            <select
              className={inputClass}
              value={
                values.confidentialityYears === null
                  ? "perpetual"
                  : String(values.confidentialityYears)
              }
              onChange={(e) =>
                update(
                  "confidentialityYears",
                  e.target.value === "perpetual" ? null : Number(e.target.value),
                )
              }
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n} year{n === 1 ? "" : "s"} from the Effective Date
                </option>
              ))}
              <option value="perpetual">In perpetuity</option>
            </select>
          </Field>
          <Field label="Governing law (state)" error={visibleErrors.governingLaw}>
            <input
              className={inputClass}
              placeholder="e.g. Delaware"
              value={values.governingLaw}
              onChange={(e) => update("governingLaw", e.target.value)}
            />
          </Field>
          <Field label="Jurisdiction" error={visibleErrors.jurisdiction}>
            <input
              className={inputClass}
              placeholder="e.g. courts located in New Castle, DE"
              value={values.jurisdiction}
              onChange={(e) => update("jurisdiction", e.target.value)}
            />
          </Field>
          <Field label="Modifications (optional)">
            <textarea
              className={inputClass}
              rows={3}
              value={values.modifications}
              onChange={(e) => update("modifications", e.target.value)}
            />
          </Field>
        </fieldset>

        <div className="flex flex-col gap-2">
          <button
            type="submit"
            className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900"
          >
            Download Markdown
          </button>
          {showErrors && !isValid && (
            <p className="text-xs text-red-600">Fix the highlighted fields to download.</p>
          )}
        </div>
      </form>

      <section className="min-w-0">
        <h2 className="mb-3 text-sm font-medium text-zinc-500">Preview</h2>
        <article className="prose prose-zinc max-w-none rounded-lg border border-zinc-200 bg-white p-8 dark:border-zinc-800 dark:bg-zinc-950 dark:prose-invert">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{markdown}</ReactMarkdown>
        </article>
      </section>
    </div>
  );
}
