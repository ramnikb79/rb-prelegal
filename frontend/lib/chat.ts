/**
 * The AI drafting conversation, and how its answers reach the form.
 *
 * The backend speaks a flat set of snake_case fields because the free models
 * fill a flat object far more reliably than a nested one. Mapping them onto
 * `MndaFormValues` happens here, so the form shape stays a frontend concern and
 * this module can be unit tested without React.
 */

import type { MndaFormValues, PartyInfo } from "@/lib/mnda";

export type ChatRole = "user" | "assistant";

export type ChatMessage = {
  role: ChatRole;
  content: string;
};

/** Fields the assistant settled this turn. Anything absent is left alone. */
export type AiFields = Record<string, string | number | boolean | null>;

export const GREETING =
  "Hi! I'll help you put together a Mutual NDA. To start, who are the two " +
  "parties, and what are you sharing confidential information for?";

const MAX_YEARS = 10;

/** A non-empty string from the assistant, or undefined to keep what we have. */
function text(fields: AiFields, key: string): string | undefined {
  const value = fields[key];
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

/**
 * A duration, where `null` means the open-ended choice ("until terminated",
 * "in perpetuity"). The open-ended flag wins, so the two can never disagree.
 */
function years(
  current: number | null,
  fields: AiFields,
  yearsKey: string,
  openEndedKey: string,
): number | null {
  if (fields[openEndedKey] === true) return null;
  const value = fields[yearsKey];
  if (typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= MAX_YEARS) {
    return value;
  }
  return current;
}

function party(current: PartyInfo, fields: AiFields, prefix: string): PartyInfo {
  return {
    name: text(fields, `${prefix}_name`) ?? current.name,
    title: text(fields, `${prefix}_title`) ?? current.title,
    company: text(fields, `${prefix}_company`) ?? current.company,
    noticeAddress: text(fields, `${prefix}_notice_address`) ?? current.noticeAddress,
  };
}

/** The whole draft as the flat fields the assistant speaks. */
export function toAiFields(values: MndaFormValues): AiFields {
  return {
    party1_name: values.party1.name,
    party1_title: values.party1.title,
    party1_company: values.party1.company,
    party1_notice_address: values.party1.noticeAddress,
    party2_name: values.party2.name,
    party2_title: values.party2.title,
    party2_company: values.party2.company,
    party2_notice_address: values.party2.noticeAddress,
    purpose: values.purpose,
    effective_date: values.effectiveDate,
    term_years: values.termYears,
    term_until_terminated: values.termYears === null,
    confidentiality_years: values.confidentialityYears,
    confidentiality_perpetual: values.confidentialityYears === null,
    governing_law: values.governingLaw,
    jurisdiction: values.jurisdiction,
    modifications: values.modifications,
  };
}

/**
 * The fields a hand edit changed.
 *
 * Editing the form teaches the assistant as much as talking to it does, so the
 * changed fields join what it already knows and it stops asking about them.
 */
export function changedFields(before: MndaFormValues, after: MndaFormValues): AiFields {
  const previous = toAiFields(before);
  return Object.fromEntries(
    Object.entries(toAiFields(after)).filter(([key, value]) => previous[key] !== value),
  );
}

/** Merges one turn's answers over the draft, leaving untouched fields as they are. */
export function applyFields(values: MndaFormValues, fields: AiFields): MndaFormValues {
  return {
    party1: party(values.party1, fields, "party1"),
    party2: party(values.party2, fields, "party2"),
    purpose: text(fields, "purpose") ?? values.purpose,
    effectiveDate: text(fields, "effective_date") ?? values.effectiveDate,
    termYears: years(values.termYears, fields, "term_years", "term_until_terminated"),
    confidentialityYears: years(
      values.confidentialityYears,
      fields,
      "confidentiality_years",
      "confidentiality_perpetual",
    ),
    governingLaw: text(fields, "governing_law") ?? values.governingLaw,
    jurisdiction: text(fields, "jurisdiction") ?? values.jurisdiction,
    modifications: text(fields, "modifications") ?? values.modifications,
  };
}
