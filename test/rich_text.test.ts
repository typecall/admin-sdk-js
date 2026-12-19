import { describe, it, expect } from "vitest";
import {
  defaultRichTextAnnotations,
  createPlainTextDocument,
  richTextToPlainText,
  type RichTextDocument,
} from "../src/helpers/common/rich_text";

describe("RichText helpers", () => {
  it("creates default annotations with all formatting disabled", () => {
    expect(defaultRichTextAnnotations()).toEqual({
      bold: false,
      italic: false,
      underline: false,
      strikethrough: false,
      code: false,
    });
  });

  it("round-trips empty, single-line, and multi-line plain text", () => {
    expect(createPlainTextDocument("")).toEqual({ blocks: [] });
    expect(richTextToPlainText(createPlainTextDocument(""))).toBe("");

    const doc = createPlainTextDocument("Hello\n\nWorld");
    expect(doc.blocks).toHaveLength(3);
    expect(richTextToPlainText(doc)).toBe("Hello\n\nWorld");
  });

  it("renders headings, code blocks, quotes, lists, and mentions to plain text", () => {
    const annotations = defaultRichTextAnnotations();
    const doc: RichTextDocument = {
      blocks: [
        {
          block_type: "Heading",
          block: {
            level: "H1",
            spans: [
              {
                annotations,
                content_type: "Text",
                content: { text: "Release Notes", link: null },
              },
            ],
          },
        },
        {
          block_type: "Paragraph",
          block: {
            spans: [
              {
                annotations,
                content_type: "Text",
                content: { text: "Ping ", link: null },
              },
              {
                annotations,
                content_type: "Mention",
                content: { handle: "usr:01919864-118c-7f55-8329-8730b6297314" },
              },
            ],
          },
        },
        {
          block_type: "Quote",
          block: {
            spans: [],
            children: [
              {
                block_type: "Paragraph",
                block: {
                  spans: [
                    {
                      annotations,
                      content_type: "Text",
                      content: { text: "Quoted line", link: null },
                    },
                  ],
                },
              },
            ],
          },
        },
        {
          block_type: "BulletedListItem",
          block: {
            spans: [
              {
                annotations,
                content_type: "Text",
                content: { text: "Item 1", link: null },
              },
            ],
            children: [
              {
                block_type: "NumberedListItem",
                block: {
                  spans: [
                    {
                      annotations,
                      content_type: "Text",
                      content: { text: "Sub-item 1.1", link: null },
                    },
                  ],
                  children: [],
                },
              },
            ],
          },
        },
        {
          block_type: "CodeBlock",
          block: {
            code: "const x = 1;",
            language: "Typescript",
          },
        },
      ],
    };

    expect(richTextToPlainText(doc)).toBe(
      [
        "Release Notes",
        "Ping @usr:01919864-118c-7f55-8329-8730b6297314",
        "Quoted line",
        "Item 1",
        "Sub-item 1.1",
        "const x = 1;",
      ].join("\n"),
    );

    expect(
      richTextToPlainText(doc, (handle) =>
        handle.startsWith("usr:") ? "@John" : `@${handle}`,
      ),
    ).toContain("Ping @John");
  });
});
