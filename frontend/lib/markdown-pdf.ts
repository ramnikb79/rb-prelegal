import { jsPDF } from "jspdf";
import { parseMarkdown, type Block } from "./markdown-blocks";

const MARGIN = 60;
const BODY_SIZE = 10.5;
const LINE_HEIGHT = 1.45;

type Layout = {
  doc: jsPDF;
  y: number;
  pageHeight: number;
  width: number;
};

function ensureSpace(layout: Layout, needed: number) {
  if (layout.y + needed > layout.pageHeight - MARGIN) {
    layout.doc.addPage();
    layout.y = MARGIN;
  }
}

/** Writes wrapped text at the current position and advances the cursor. */
function writeText(
  layout: Layout,
  text: string,
  { size = BODY_SIZE, style = "normal", x = MARGIN, maxWidth = layout.width, align = "left" as "left" | "center" } = {},
) {
  const { doc } = layout;
  doc.setFont("helvetica", style);
  doc.setFontSize(size);
  const lineHeight = size * LINE_HEIGHT;
  for (const line of doc.splitTextToSize(text, maxWidth) as string[]) {
    ensureSpace(layout, lineHeight);
    const lineX = align === "center" ? layout.doc.internal.pageSize.getWidth() / 2 : x;
    layout.y += lineHeight;
    doc.text(line, lineX, layout.y, { align });
  }
}

function writeBlock(layout: Layout, block: Block) {
  const gap = (amount: number) => {
    layout.y += amount;
  };

  switch (block.type) {
    case "heading": {
      const sizes = { 1: 18, 2: 13, 3: 10 } as const;
      gap(block.level === 1 ? 4 : 10);
      writeText(layout, block.level === 3 ? block.text.toUpperCase() : block.text, {
        size: sizes[block.level],
        style: "bold",
        align: block.level === 1 ? "center" : "left",
      });
      gap(4);
      return;
    }
    case "paragraph":
      writeText(layout, block.text);
      gap(6);
      return;
    case "item": {
      const indent = 18;
      writeText(layout, `${block.marker}  ${block.text}`, {
        x: MARGIN + indent,
        maxWidth: layout.width - indent,
      });
      gap(4);
      return;
    }
    case "rule":
      gap(6);
      layout.doc.setDrawColor(180);
      layout.doc.line(MARGIN, layout.y, MARGIN + layout.width, layout.y);
      gap(10);
      return;
    case "table":
      writeTable(layout, block.rows);
      gap(8);
      return;
  }
}

function writeTable(layout: Layout, rows: string[][]) {
  const { doc } = layout;
  const columns = Math.max(...rows.map((r) => r.length));
  const colWidth = layout.width / columns;
  const padding = 4;

  rows.forEach((row, rowIndex) => {
    const isHeader = rowIndex === 0;
    doc.setFont("helvetica", isHeader ? "bold" : "normal");
    doc.setFontSize(BODY_SIZE - 0.5);
    const wrapped = Array.from({ length: columns }, (_, c) =>
      doc.splitTextToSize(row[c] ?? "", colWidth - padding * 2) as string[],
    );
    const lineCount = Math.max(1, ...wrapped.map((lines) => lines.length));
    const rowHeight = lineCount * (BODY_SIZE - 0.5) * LINE_HEIGHT + padding * 2;

    ensureSpace(layout, rowHeight);
    wrapped.forEach((lines, c) => {
      lines.forEach((line, l) => {
        const lineY = layout.y + padding + (l + 1) * (BODY_SIZE - 0.5) * LINE_HEIGHT;
        doc.text(line, MARGIN + c * colWidth + padding, lineY);
      });
    });
    layout.y += rowHeight;
    doc.setDrawColor(200);
    doc.line(MARGIN, layout.y, MARGIN + layout.width, layout.y);
  });
}

/** Renders the MNDA Markdown to a Letter-size PDF document. */
export function markdownToPdf(markdown: string): jsPDF {
  const doc = new jsPDF({ unit: "pt", format: "letter" });
  const layout: Layout = {
    doc,
    y: MARGIN,
    pageHeight: doc.internal.pageSize.getHeight(),
    width: doc.internal.pageSize.getWidth() - MARGIN * 2,
  };
  for (const block of parseMarkdown(markdown)) writeBlock(layout, block);
  return doc;
}
