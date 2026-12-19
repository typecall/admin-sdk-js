import type { Handle } from "../../fabric/common/handle.js";
import type {
  RichTextAnnotations,
  RichTextBlock,
  RichTextDocument,
  RichTextSpan,
} from "../../fabric/common/rich_text.js";

export type * from "../../fabric/common/rich_text.js";

export function defaultRichTextAnnotations(): RichTextAnnotations {
  return {
    bold: false,
    italic: false,
    underline: false,
    strikethrough: false,
    code: false,
  };
}

export function createPlainTextDocument(text: string): RichTextDocument {
  if (text.length === 0) {
    return { blocks: [] };
  }

  return {
    blocks: text.split("\n").map((line) => ({
      block_type: "Paragraph",
      block: {
        spans:
          line.length === 0
            ? []
            : [
                {
                  annotations: defaultRichTextAnnotations(),
                  content_type: "Text",
                  content: {
                    text: line,
                    link: null,
                  },
                },
              ],
      },
    })),
  };
}

function spansToPlainText(
  spans: readonly RichTextSpan[],
  resolveMention: (handle: Handle) => string,
): string {
  return spans
    .map((span) =>
      span.content_type === "Text"
        ? span.content.text
        : resolveMention(span.content.handle),
    )
    .join("");
}

function collectBlockPlainText(
  block: RichTextBlock,
  lines: string[],
  resolveMention: (handle: Handle) => string,
): void {
  switch (block.block_type) {
    case "Paragraph":
    case "Heading":
      lines.push(spansToPlainText(block.block.spans, resolveMention));
      break;
    case "CodeBlock":
      lines.push(block.block.code);
      break;
    case "Quote":
      if (block.block.spans.length > 0 || block.block.children.length === 0) {
        lines.push(spansToPlainText(block.block.spans, resolveMention));
      }
      for (const child of block.block.children) {
        collectBlockPlainText(child, lines, resolveMention);
      }
      break;
    case "BulletedListItem":
    case "NumberedListItem":
      lines.push(spansToPlainText(block.block.spans, resolveMention));
      for (const child of block.block.children) {
        collectBlockPlainText(child, lines, resolveMention);
      }
      break;
    default: {
      const exhaustive: never = block;
      return exhaustive;
    }
  }
}

export function richTextToPlainText(
  doc: RichTextDocument,
  resolveMention: (handle: Handle) => string = (handle) => `@${handle}`,
): string {
  const lines: string[] = [];
  for (const block of doc.blocks) {
    collectBlockPlainText(block, lines, resolveMention);
  }
  return lines.join("\n");
}
