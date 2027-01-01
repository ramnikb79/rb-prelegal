import { describe, expect, it } from "vitest";
import { applyFields, changedFields, toAiFields, type AiFields } from "./chat";
import { emptyMndaValues, type MndaFormValues } from "./mnda";

const draft: MndaFormValues = {
  ...emptyMndaValues,
  party1: { name: "Ada", title: "CEO", company: "Engines", noticeAddress: "ada@example.com" },
  termYears: 2,
};

describe("applyFields", () => {
  it("fills a party from the flat names the assistant uses", () => {
    const result = applyFields(emptyMndaValues, {
      party2_name: "Alan Turing",
      party2_title: "CTO",
      party2_company: "Bletchley Labs",
      party2_notice_address: "1 Park Road, London",
    });
    expect(result.party2).toEqual({
      name: "Alan Turing",
      title: "CTO",
      company: "Bletchley Labs",
      noticeAddress: "1 Park Road, London",
    });
  });

  it("leaves fields the turn did not mention alone", () => {
    const result = applyFields(draft, { governing_law: "Delaware" });
    expect(result.party1).toEqual(draft.party1);
    expect(result.termYears).toBe(2);
    expect(result.governingLaw).toBe("Delaware");
  });

  it("ignores nulls and blanks so a turn cannot wipe the draft", () => {
    const result = applyFields(draft, { party1_name: null, party1_title: "   " });
    expect(result.party1.name).toBe("Ada");
    expect(result.party1.title).toBe("CEO");
  });

  it("trims whatever the model sends", () => {
    expect(applyFields(emptyMndaValues, { governing_law: "  Delaware \n" }).governingLaw).toBe(
      "Delaware",
    );
  });

  it("reads the open-ended flag as the null the form expects", () => {
    expect(applyFields(draft, { term_until_terminated: true }).termYears).toBeNull();
    expect(
      applyFields(draft, { confidentiality_perpetual: true }).confidentialityYears,
    ).toBeNull();
  });

  it("lets the open-ended flag win over a years value in the same turn", () => {
    const result = applyFields(draft, { term_years: 5, term_until_terminated: true });
    expect(result.termYears).toBeNull();
  });

  it("keeps the current years when the model sends an out-of-range one", () => {
    expect(applyFields(draft, { term_years: 0 }).termYears).toBe(2);
    expect(applyFields(draft, { term_years: 99 }).termYears).toBe(2);
    expect(applyFields(draft, { term_years: 2.5 }).termYears).toBe(2);
  });

  it("ignores a value of the wrong type", () => {
    const junk = { term_years: "two", party1_name: 7 } as unknown as AiFields;
    const result = applyFields(draft, junk);
    expect(result.termYears).toBe(2);
    expect(result.party1.name).toBe("Ada");
  });

  it("does not mutate the draft it was given", () => {
    const before = structuredClone(draft);
    applyFields(draft, { party1_name: "Grace" });
    expect(draft).toEqual(before);
  });
});

describe("toAiFields", () => {
  it("flattens the parties", () => {
    const fields = toAiFields(draft);
    expect(fields.party1_name).toBe("Ada");
    expect(fields.party1_notice_address).toBe("ada@example.com");
  });

  it("spells an open-ended term as a flag the model can read", () => {
    const fields = toAiFields({ ...draft, termYears: null });
    expect(fields.term_until_terminated).toBe(true);
    expect(fields.term_years).toBeNull();
  });

  it("round-trips through applyFields", () => {
    expect(applyFields(emptyMndaValues, toAiFields(draft))).toEqual(draft);
  });
});

describe("changedFields", () => {
  it("reports only what a hand edit touched", () => {
    const next = { ...draft, governingLaw: "Delaware" };
    expect(changedFields(draft, next)).toEqual({ governing_law: "Delaware" });
  });

  it("reports nothing when nothing changed", () => {
    expect(changedFields(draft, { ...draft })).toEqual({});
  });

  it("reports a nested party edit", () => {
    const next = { ...draft, party1: { ...draft.party1, company: "Analytical Engines Ltd" } };
    expect(changedFields(draft, next)).toEqual({ party1_company: "Analytical Engines Ltd" });
  });

  it("reports both halves of a switch to an open-ended term", () => {
    expect(changedFields(draft, { ...draft, termYears: null })).toEqual({
      term_years: null,
      term_until_terminated: true,
    });
  });
});
