"use client";

import type { ReactNode } from "react";
import type { MndaErrors, MndaFormValues, PartyInfo } from "@/lib/mnda";

type Props = {
  values: MndaFormValues;
  errors: MndaErrors;
  onChange: (values: MndaFormValues) => void;
};

export const inputClass =
  "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-zinc-100";

function SectionHeading({ children }: { children: ReactNode }) {
  return (
    <h3 className="border-b border-zinc-200 pb-2 text-xs font-semibold tracking-wider text-zinc-500 uppercase">
      {children}
    </h3>
  );
}

function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-medium text-zinc-800">{label}</span>
      {children}
      {hint && !error && <span className="text-xs text-zinc-500">{hint}</span>}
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
  errors: MndaErrors;
  onChange: (party: PartyInfo) => void;
}) {
  const set = (key: keyof PartyInfo) => (value: string) => onChange({ ...party, [key]: value });
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm font-semibold text-zinc-900">{heading}</p>
      <Field label="Name" error={errors[`${prefix}.name`]}>
        <input className={inputClass} value={party.name} onChange={(e) => set("name")(e.target.value)} />
      </Field>
      <Field label="Title">
        <input className={inputClass} value={party.title} onChange={(e) => set("title")(e.target.value)} />
      </Field>
      <Field label="Company" error={errors[`${prefix}.company`]}>
        <input className={inputClass} value={party.company} onChange={(e) => set("company")(e.target.value)} />
      </Field>
      <Field label="Notice address" hint="Email or postal address" error={errors[`${prefix}.noticeAddress`]}>
        <input
          className={inputClass}
          value={party.noticeAddress}
          onChange={(e) => set("noticeAddress")(e.target.value)}
        />
      </Field>
    </div>
  );
}

/** Radio option with an inline whole-number input for the year count. */
function YearsOption({
  name,
  checked,
  years,
  suffix,
  onSelect,
  onYearsChange,
}: {
  name: string;
  checked: boolean;
  years: number | null;
  suffix: string;
  onSelect: () => void;
  onYearsChange: (years: number) => void;
}) {
  return (
    <label className="flex flex-wrap items-center gap-2 text-sm text-zinc-800">
      <input type="radio" name={name} checked={checked} onChange={onSelect} className="size-4 accent-blue-600" />
      <input
        type="number"
        min={1}
        max={10}
        step={1}
        aria-label={`${name} years`}
        className="w-16 rounded-md border border-zinc-300 bg-white px-2 py-1 text-center text-sm disabled:text-zinc-400"
        disabled={!checked}
        value={years ?? ""}
        onFocus={onSelect}
        onChange={(e) => onYearsChange(Number(e.target.value))}
      />
      <span>{suffix}</span>
    </label>
  );
}

export default function MndaForm({ values, errors, onChange }: Props) {
  const update = <K extends keyof MndaFormValues>(key: K, value: MndaFormValues[K]) =>
    onChange({ ...values, [key]: value });

  return (
    <form className="flex flex-col gap-8" onSubmit={(e) => e.preventDefault()} noValidate>
      <section className="flex flex-col gap-4">
        <SectionHeading>Parties</SectionHeading>
        <PartyFields
          prefix="party1"
          heading="Party 1"
          party={values.party1}
          errors={errors}
          onChange={(p) => update("party1", p)}
        />
        <PartyFields
          prefix="party2"
          heading="Party 2"
          party={values.party2}
          errors={errors}
          onChange={(p) => update("party2", p)}
        />
      </section>

      <section className="flex flex-col gap-5">
        <SectionHeading>Agreement details</SectionHeading>
        <Field label="Purpose" hint="How Confidential Information may be used" error={errors.purpose}>
          <textarea
            className={inputClass}
            rows={3}
            value={values.purpose}
            onChange={(e) => update("purpose", e.target.value)}
          />
        </Field>
        <Field label="Effective date" error={errors.effectiveDate}>
          <input
            type="date"
            className={inputClass}
            value={values.effectiveDate}
            onChange={(e) => update("effectiveDate", e.target.value)}
          />
        </Field>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-zinc-800">MNDA term</span>
          <YearsOption
            name="term"
            checked={values.termYears !== null}
            years={values.termYears}
            suffix="year(s) from Effective Date"
            onSelect={() => update("termYears", values.termYears ?? 1)}
            onYearsChange={(n) => update("termYears", n)}
          />
          <label className="flex items-center gap-2 text-sm text-zinc-800">
            <input
              type="radio"
              name="term"
              checked={values.termYears === null}
              onChange={() => update("termYears", null)}
              className="size-4 accent-blue-600"
            />
            Continues until terminated
          </label>
          {errors.termYears && <span className="text-xs text-red-600">{errors.termYears}</span>}
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-zinc-800">Term of confidentiality</span>
          <YearsOption
            name="confidentiality"
            checked={values.confidentialityYears !== null}
            years={values.confidentialityYears}
            suffix="year(s) from Effective Date (trade secrets protected longer)"
            onSelect={() => update("confidentialityYears", values.confidentialityYears ?? 1)}
            onYearsChange={(n) => update("confidentialityYears", n)}
          />
          <label className="flex items-center gap-2 text-sm text-zinc-800">
            <input
              type="radio"
              name="confidentiality"
              checked={values.confidentialityYears === null}
              onChange={() => update("confidentialityYears", null)}
              className="size-4 accent-blue-600"
            />
            In perpetuity
          </label>
          {errors.confidentialityYears && (
            <span className="text-xs text-red-600">{errors.confidentialityYears}</span>
          )}
        </div>
      </section>

      <section className="flex flex-col gap-5">
        <SectionHeading>Governing law &amp; jurisdiction</SectionHeading>
        <Field label="Governing law (state)" error={errors.governingLaw}>
          <input
            className={inputClass}
            placeholder="e.g. Delaware"
            value={values.governingLaw}
            onChange={(e) => update("governingLaw", e.target.value)}
          />
        </Field>
        <Field label="Jurisdiction" error={errors.jurisdiction}>
          <input
            className={inputClass}
            placeholder="e.g. courts located in New Castle, DE"
            value={values.jurisdiction}
            onChange={(e) => update("jurisdiction", e.target.value)}
          />
        </Field>
      </section>

      <section className="flex flex-col gap-5">
        <SectionHeading>Additional terms</SectionHeading>
        <Field label="Modifications" hint="Optional. Any changes to the standard terms.">
          <textarea
            className={inputClass}
            rows={3}
            value={values.modifications}
            onChange={(e) => update("modifications", e.target.value)}
          />
        </Field>
      </section>
    </form>
  );
}
