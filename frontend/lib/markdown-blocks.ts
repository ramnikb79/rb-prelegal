/**
 * A deliberately small Markdown parser for the subset the MNDA generator emits:
 * headings, paragraphs, numbered or bulleted items, horizontal rules and pipe
 * tables. It feeds the PDF renderer, which needs structure rather than HTML.
 */

export type Block =
  | { type: "heading"; level: 1 | 2 | 3; text: string }
  | { type: "paragraph"; text: string }
  | { type: "item"; marker: string; text: string }
  | { type: "table"; rows: string[][] }
  | { type: "rule" };

const HEADING = /^(#{1,3})\s+(.*)$/;
const ITEM = /^(\d+\.|[-*])\s+(.*)$/;
const TABLE_SEPARATOR = /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?$/;
const RULE = /^-{3,}$/;

/** Removes the inline Markdown that has no meaning in a plain-text PDF. */
export function stripInlineMarkdown(text: string): string {
  return text
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/\*(.+?)\*/g, "$1");
}

/** Splits a pipe-table row into trimmed cells, honouring escaped pipes. */
function splitRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  return trimmed
    .split(/(?<!\\)\|/)
    .map((cell) => stripInlineMarkdown(cell.trim().replace(/\\\|/g, "|")));
}

export function parseMarkdown(markdown: string): Block[] {
  const lines = markdown.split(/\r?\n/);
  const blocks: Block[] = [];
  let paragraph: string[] = [];

  const flushParagraph = () => {
    if (paragraph.length) {
      blocks.push({ type: "paragraph", text: stripInlineMarkdown(paragraph.join(" ")) });
      paragraph = [];
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();

    if (!line) {
      flushParagraph();
      continue;
    }

    if (line.startsWith("|")) {
      flushParagraph();
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        const row = lines[i].trim();
        if (!TABLE_SEPARATOR.test(row)) rows.push(splitRow(row));
        i++;
      }
      i--; // the loop's own increment moves past the last table line
      blocks.push({ type: "table", rows });
      continue;
    }

    const heading = HEADING.exec(line);
    if (heading) {
      flushParagraph();
      blocks.push({
        type: "heading",
        level: heading[1].length as 1 | 2 | 3,
        text: stripInlineMarkdown(heading[2]),
      });
      continue;
    }

    if (RULE.test(line)) {
      flushParagraph();
      blocks.push({ type: "rule" });
      continue;
    }

    const item = ITEM.exec(line);
    if (item) {
      flushParagraph();
      const marker = item[1] === "-" || item[1] === "*" ? "\u2022" : item[1];
      blocks.push({ type: "item", marker, text: stripInlineMarkdown(item[2]) });
      continue;
    }

    paragraph.push(line);
  }

  flushParagraph();
  return blocks;
}
