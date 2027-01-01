import { describe, expect, it } from "vitest";
import {
  buildMndaMarkdown,
  emptyMndaValues,
  formatEffectiveDate,
  mndaFileName,
  stripCoverPageLinks,
  validateMnda,
  type MndaFormValues,
} from "./mnda";

const validValues: MndaFormValues = {
  party1: {
    name: "Ada Lovelace",
    title: "CEO",
    company: "Analytical Engines Ltd",
    noticeAddress: "ada@example.com",
  },
  party2: {
    name: "Alan Turing",
    title: "CTO",
    company: "Bletchley Labs",
    noticeAddress: "1 Park Road, London",
  },
  purpose: "Evaluating a partnership.",
  effectiveDate: "2027-01-15",
  termYears: 2,
  confidentialityYears: null,
  governingLaw: "Delaware",
  jurisdiction: "courts located in New Castle, DE",
  modifications: "",
};

describe("validateMnda", () => {
  it("accepts a complete form", () => {
    expect(validateMnda(validValues)).toEqual({});
  });

  it("reports every missing required field", () => {
    const errors = validateMnda(emptyMndaValues);
    expect(Object.keys(errors).sort()).toEqual(
      [
        "party1.company",
        "party1.name",
        "party1.noticeAddress",
        "party2.company",
        "party2.name",
        "party2.noticeAddress",
        "effectiveDate",
        "governingLaw",
        "jurisdiction",
      ].sort(),
    );
  });

  it("rejects impossible dates", () => {
    expect(validateMnda({ ...validValues, effectiveDate: "2027-02-30" })).toHaveProperty(
      "effectiveDate",
    );
    expect(validateMnda({ ...validValues, effectiveDate: "not-a-date" })).toHaveProperty(
      "effectiveDate",
    );
  });

  it("rejects term lengths outside 1-10 whole years", () => {
    expect(validateMnda({ ...validValues, termYears: 0 })).toHaveProperty("termYears");
    expect(validateMnda({ ...validValues, termYears: 11 })).toHaveProperty("termYears");
    expect(validateMnda({ ...validValues, termYears: 1.5 })).toHaveProperty("termYears");
    expect(validateMnda({ ...validValues, confidentialityYears: 0 })).toHaveProperty(
      "confidentialityYears",
    );
  });

  it("allows null for 'until terminated' and 'in perpetuity'", () => {
    expect(validateMnda({ ...validValues, termYears: null, confidentialityYears: null })).toEqual(
      {},
    );
  });
});

describe("mndaFileName", () => {
  it("builds a safe file name from both party names", () => {
    expect(mndaFileName(validValues, "pdf")).toBe("Mutual-NDA-Ada-Lovelace-Alan-Turing.pdf");
    expect(
      mndaFileName(
        { ...validValues, party2: { ...validValues.party2, name: "  Acme/Corp & Co.  " } },
        "md",
      ),
    ).toBe("Mutual-NDA-Ada-Lovelace-Acme-Corp-Co.md");
  });
});

describe("formatEffectiveDate", () => {
  it("formats ISO dates without timezone drift", () => {
    expect(formatEffectiveDate("2027-01-01")).toBe("January 1, 2027");
    expect(formatEffectiveDate("2027-12-31")).toBe("December 31, 2027");
  });
});

describe("stripCoverPageLinks", () => {
  it("replaces coverpage span links with their text", () => {
    const input = 'Use for the <span class="coverpage_link">Purpose</span> only.';
    expect(stripCoverPageLinks(input)).toBe("Use for the Purpose only.");
  });
});

describe("buildMndaMarkdown", () => {
  const terms = "# Standard Terms\n\n1. Text for the <span class=\"coverpage_link\">Purpose</span>.";

  it("fills the cover page from the form values", () => {
    const md = buildMndaMarkdown(validValues, terms);
    expect(md).toContain("Evaluating a partnership.");
    expect(md).toContain("January 15, 2027");
    expect(md).toContain("Expires 2 years from Effective Date.");
    expect(md).toContain("In perpetuity.");
    expect(md).toContain("Governing Law: Delaware");
    expect(md).toContain("Jurisdiction: courts located in New Castle, DE");
    expect(md).toContain("| Print Name | Ada Lovelace | Alan Turing |");
    expect(md).toContain("| Notice Address | ada@example.com | 1 Park Road, London |");
  });

  it("uses 'until terminated' and singular year wording", () => {
    const md = buildMndaMarkdown(
      { ...validValues, termYears: null, confidentialityYears: 1 },
      terms,
    );
    expect(md).toContain("Continues until terminated in accordance with the terms of the MNDA.");
    expect(md).toContain("1 year from Effective Date, but in the case of trade secrets");
  });

  it("defaults modifications to None and keeps the standard terms with links stripped", () => {
    const md = buildMndaMarkdown(validValues, terms);
    expect(md).toContain("### MNDA Modifications\n\nNone.");
    expect(md).toContain("# Standard Terms");
    expect(md).toContain("Text for the Purpose.");
    expect(md).not.toContain("coverpage_link");
  });

  it("escapes pipes and newlines in table cells so the table stays intact", () => {
    const md = buildMndaMarkdown(
      { ...validValues, party1: { ...validValues.party1, company: "A | B\nC" } },
      terms,
    );
    expect(md).toContain("| Company | A \\| B C | Bletchley Labs |");
  });
});
