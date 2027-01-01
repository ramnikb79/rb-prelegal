import { describe, expect, it } from "vitest";
import { parseMarkdown, stripInlineMarkdown } from "./markdown-blocks";
import { markdownToPdf } from "./markdown-pdf";

describe("stripInlineMarkdown", () => {
  it("removes bold, italics and link markup", () => {
    expect(stripInlineMarkdown("**Cover Page** and [docs](https://x.y) *here*")).toBe(
      "Cover Page and docs here",
    );
  });
});

describe("parseMarkdown", () => {
  it("parses headings, paragraphs, items and rules", () => {
    const blocks = parseMarkdown(
      ["# Title", "", "Some text", "continued.", "", "1. **One**.", "2. Two", "", "---"].join("\n"),
    );
    expect(blocks).toEqual([
      { type: "heading", level: 1, text: "Title" },
      { type: "paragraph", text: "Some text continued." },
      { type: "item", marker: "1.", text: "One." },
      { type: "item", marker: "2.", text: "Two" },
      { type: "rule" },
    ]);
  });

  it("parses a pipe table, dropping the separator row and keeping empty cells", () => {
    const blocks = parseMarkdown(
      ["| | PARTY 1 | PARTY 2 |", "| :--- | :----: | :----: |", "| Signature | | |", "| Company | A \\| B | C |"].join("\n"),
    );
    expect(blocks).toEqual([
      {
        type: "table",
        rows: [
          ["", "PARTY 1", "PARTY 2"],
          ["Signature", "", ""],
          ["Company", "A | B", "C"],
        ],
      },
    ]);
  });

  it("keeps a table followed by a paragraph separate", () => {
    const blocks = parseMarkdown("| a | b |\n| - | - |\n| 1 | 2 |\n\nAfter");
    expect(blocks.map((b) => b.type)).toEqual(["table", "paragraph"]);
  });
});

describe("markdownToPdf", () => {
  it("produces a PDF document with pages", () => {
    const longBody = Array.from({ length: 1000 }, () => "Body text.").join(" ");
    const md = ["# Mutual Non-Disclosure Agreement", "", longBody].join("\n");
    const doc = markdownToPdf(md);
    const bytes = doc.output("arraybuffer");
    const header = new TextDecoder().decode(new Uint8Array(bytes).slice(0, 5));
    expect(header).toBe("%PDF-");
    expect(doc.getNumberOfPages()).toBeGreaterThan(1);
  });
});
