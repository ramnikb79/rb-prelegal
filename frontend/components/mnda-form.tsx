"use client";

import type { MndaErrors, MndaFormValues, PartyInfo } from "@/lib/mnda";
import { Field, SectionHeading, inputClass } from "@/components/ui";

type Props = {
  values: MndaFormValues;
  errors: MndaErrors;
  onChange: (values: MndaFormValues) => void;
};

const radioClass = "size-4 accent-[var(--color-brand)]";

const PARTY_FIELDS: { key: keyof PartyInfo; label: string; hint?: string }[] = [
  { key: "name", label: "Name" },
  { key: "title", label: "Title" },
  { key: "company", label: "Company" },
  { key: "noticeAddress", label: "Notice address", hint: "Email or postal address" },
];

/** The two parties sit side by side, so their details read as a pair. */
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
  return (
    <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
      <p className="text-sm font-semibold text-brand">{heading}</p>
      {PARTY_FIELDS.map(({ key, label, hint }) => (
        <Field key={key} label={label} hint={hint} error={errors[`${prefix}.${key}`]}>
          <input
            className={inputClass}
            value={party[key]}
            onChange={(e) => onChange({ ...party, [key]: e.target.value })}
          />
        </Field>
      ))}
    </div>
  );
}

/**
 * A duration expressed either as a whole number of years or as an open-ended
 * alternative ("continues until terminated", "in perpetuity"). `null` years
 * means the open-ended option is chosen.
 */
function YearsChoice({
  name,
  label,
  years,
  suffix,
  openLabel,
  error,
  onChange,
}: {
  name: string;
  label: string;
  years: number | null;
  suffix: string;
  openLabel: string;
  error?: string;
  onChange: (years: number | null) => void;
}) {
  const hasYears = years !== null;
  const selectYears = () => onChange(years ?? 1);

  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-medium text-navy">{label}</span>
      <label className="flex flex-wrap items-center gap-2 text-sm text-navy">
        <input
          type="radio"
          name={name}
          checked={hasYears}
          onChange={selectYears}
          className={radioClass}
        />
        <input
          type="number"
          min={1}
          max={10}
          step={1}
          aria-label={`${name} years`}
          className="w-16 rounded-md border border-slate-300 bg-white px-2 py-1 text-center text-sm disabled:text-muted"
          disabled={!hasYears}
          value={years ?? ""}
          onFocus={selectYears}
          onChange={(e) => onChange(Number(e.target.value))}
        />
        <span>{suffix}</span>
      </label>
      <label className="flex items-center gap-2 text-sm text-navy">
        <input
          type="radio"
          name={name}
          checked={!hasYears}
          onChange={() => onChange(null)}
          className={radioClass}
        />
        {openLabel}
      </label>
      {error && <span className="text-xs font-medium text-red-600">{error}</span>}
    </div>
  );
}

export default function MndaForm({ values, errors, onChange }: Props) {
  const update = <K extends keyof MndaFormValues>(key: K, value: MndaFormValues[K]) =>
    onChange({ ...values, [key]: value });

  return (
    <form className="flex flex-col gap-8 px-6 py-6" onSubmit={(e) => e.preventDefault()} noValidate>
      <section className="flex flex-col gap-4">
        <SectionHeading>Parties</SectionHeading>
        <div className="grid gap-4 sm:grid-cols-2">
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
        </div>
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

        <div className="grid gap-5 sm:grid-cols-2">
          <YearsChoice
            name="term"
            label="MNDA term"
            years={values.termYears}
            suffix="year(s) from Effective Date"
            openLabel="Continues until terminated"
            error={errors.termYears}
            onChange={(n) => update("termYears", n)}
          />
          <YearsChoice
            name="confidentiality"
            label="Term of confidentiality"
            years={values.confidentialityYears}
            suffix="year(s) from Effective Date"
            openLabel="In perpetuity"
            error={errors.confidentialityYears}
            onChange={(n) => update("confidentialityYears", n)}
          />
        </div>
      </section>

      <section className="flex flex-col gap-5">
        <SectionHeading>Governing law &amp; jurisdiction</SectionHeading>
        <div className="grid gap-5 sm:grid-cols-2">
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
        </div>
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
