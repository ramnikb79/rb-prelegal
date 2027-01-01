/**
 * Mutual NDA model: form types, validation, and Markdown generation.
 *
 * The cover page is generated from the form values. The standard terms are
 * the repo's templates/Mutual-NDA.md, passed in as text, so this module has no
 * file-system or React dependencies and can be unit tested directly.
 */

export type PartyInfo = {
  name: string;
  title: string;
  company: string;
  noticeAddress: string;
};

export type MndaFormValues = {
  party1: PartyInfo;
  party2: PartyInfo;
  purpose: string;
  /** ISO date, YYYY-MM-DD. */
  effectiveDate: string;
  /** Years the MNDA runs from the Effective Date, or null for "until terminated". */
  termYears: number | null;
  /** Years confidentiality lasts from the Effective Date, or null for "in perpetuity". */
  confidentialityYears: number | null;
  governingLaw: string;
  jurisdiction: string;
  modifications: string;
};

export type MndaErrors = Partial<Record<string, string>>;

export const DEFAULT_PURPOSE =
  "Evaluating whether to enter into a business relationship with the other party.";

export const emptyParty: PartyInfo = {
  name: "",
  title: "",
  company: "",
  noticeAddress: "",
};

export const emptyMndaValues: MndaFormValues = {
  party1: emptyParty,
  party2: emptyParty,
  purpose: DEFAULT_PURPOSE,
  effectiveDate: "",
  termYears: 1,
  confidentialityYears: 1,
  governingLaw: "",
  jurisdiction: "",
  modifications: "",
};

const MAX_YEARS = 10;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function isValidIsoDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return (
    date.getUTCFullYear() === y &&
    date.getUTCMonth() === m - 1 &&
    date.getUTCDate() === d
  );
}

function isValidYears(value: number | null): boolean {
  return value === null || (Number.isInteger(value) && value >= 1 && value <= MAX_YEARS);
}

/** Returns field errors keyed by field path (e.g. "party1.name"). Empty object means valid. */
export function validateMnda(values: MndaFormValues): MndaErrors {
  const errors: MndaErrors = {};

  for (const side of ["party1", "party2"] as const) {
    const party = values[side];
    const label = side === "party1" ? "Party 1" : "Party 2";
    if (!party.name.trim()) errors[`${side}.name`] = `${label} name is required.`;
    if (!party.company.trim()) errors[`${side}.company`] = `${label} company is required.`;
    if (!party.noticeAddress.trim())
      errors[`${side}.noticeAddress`] = `${label} notice address is required.`;
  }

  if (!values.purpose.trim()) errors.purpose = "Purpose is required.";
  if (!isValidIsoDate(values.effectiveDate))
    errors.effectiveDate = "Enter a valid Effective Date.";
  if (!isValidYears(values.termYears))
    errors.termYears = `Term must be a whole number of years from 1 to ${MAX_YEARS}.`;
  if (!isValidYears(values.confidentialityYears))
    errors.confidentialityYears = `Confidentiality period must be a whole number of years from 1 to ${MAX_YEARS}.`;
  if (!values.governingLaw.trim()) errors.governingLaw = "Governing law is required.";
  if (!values.jurisdiction.trim()) errors.jurisdiction = "Jurisdiction is required.";

  return errors;
}

/** Formats a YYYY-MM-DD date as e.g. "January 1, 2027" without timezone drift. */
export function formatEffectiveDate(isoDate: string): string {
  if (!isValidIsoDate(isoDate)) return isoDate;
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

const yearsLabel = (n: number) => `${n} year${n === 1 ? "" : "s"}`;

/** Makes user text safe inside a Markdown table cell. */
function cell(text: string): string {
  return text.trim().replace(/\|/g, "\\|").replace(/\s*\n\s*/g, " ");
}

/**
 * Removes the HTML span links from the Common Paper standard terms, which point
 * at cover-page fields and would otherwise show as raw markup.
 */
export function stripCoverPageLinks(standardTerms: string): string {
  return standardTerms.replace(
    /<span class="coverpage_link">([^<]*)<\/span>/g,
    "$1",
  );
}

/** A safe download name such as "Mutual-NDA-Ada-Lovelace-Alan-Turing.pdf". */
export function mndaFileName(values: MndaFormValues, extension: "md" | "pdf"): string {
  const slug = (s: string) =>
    s.trim().replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "") || "party";
  return `Mutual-NDA-${slug(values.party1.name)}-${slug(values.party2.name)}.${extension}`;
}

/** Builds the full MNDA (cover page + standard terms) as Markdown. */
export function buildMndaMarkdown(values: MndaFormValues, standardTerms: string): string {
  const { party1, party2 } = values;
  const termLine =
    values.termYears === null
      ? "Continues until terminated in accordance with the terms of the MNDA."
      : `Expires ${yearsLabel(values.termYears)} from Effective Date.`;
  const confidentialityLine =
    values.confidentialityYears === null
      ? "In perpetuity."
      : `${yearsLabel(values.confidentialityYears)} from Effective Date, but in the case of trade secrets until Confidential Information is no longer considered a trade secret under applicable laws.`;

  const cover = [
    "# Mutual Non-Disclosure Agreement",
    "",
    "Common Paper Mutual NDA Standard Terms Version 1.0",
    "",
    "This Mutual Non-Disclosure Agreement (the \u201cMNDA\u201d) consists of: (1) this Cover Page (\u201c**Cover Page**\u201d) and (2) the Common Paper Mutual NDA Standard Terms (\u201c**Standard Terms**\u201d). Any modifications of the Standard Terms are made on the Cover Page, which controls over conflicts with the Standard Terms.",
    "",
    "## Cover Page",
    "",
    "### Purpose",
    "",
    values.purpose.trim(),
    "",
    "### Effective Date",
    "",
    formatEffectiveDate(values.effectiveDate),
    "",
    "### MNDA Term",
    "",
    termLine,
    "",
    "### Term of Confidentiality",
    "",
    confidentialityLine,
    "",
    "### Governing Law & Jurisdiction",
    "",
    `Governing Law: ${values.governingLaw.trim()}`,
    "",
    `Jurisdiction: ${values.jurisdiction.trim()}`,
    "",
    "### MNDA Modifications",
    "",
    values.modifications.trim() || "None.",
    "",
    "By signing this Cover Page, each party agrees to enter into this MNDA as of the Effective Date.",
    "",
    "| | PARTY 1 | PARTY 2 |",
    "| :--- | :----: | :----: |",
    "| Signature | | |",
    `| Print Name | ${cell(party1.name)} | ${cell(party2.name)} |`,
    `| Title | ${cell(party1.title)} | ${cell(party2.title)} |`,
    `| Company | ${cell(party1.company)} | ${cell(party2.company)} |`,
    `| Notice Address | ${cell(party1.noticeAddress)} | ${cell(party2.noticeAddress)} |`,
    "| Date | | |",
  ];

  return [cover.join("\n"), "", "---", "", stripCoverPageLinks(standardTerms).trim(), ""].join("\n");
}
