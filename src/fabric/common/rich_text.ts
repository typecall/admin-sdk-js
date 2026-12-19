// DO NOT EDIT — auto-generated

import type { Handle } from "./handle.js";

export interface RichTextDocument {
  blocks: RichTextBlock[];
}

export type RichTextBlock =
  | { block_type: "Paragraph"; block: RichTextParagraph }
  | { block_type: "CodeBlock"; block: RichTextCodeBlock }
  | { block_type: "Quote"; block: RichTextQuote }
  | { block_type: "BulletedListItem"; block: RichTextBulletedListItem }
  | { block_type: "NumberedListItem"; block: RichTextNumberedListItem }
  | { block_type: "Heading"; block: RichTextHeading };

export interface RichTextParagraph {
  spans: RichTextSpan[];
}

export interface RichTextCodeBlock {
  code: string;
  language?: CodeLanguage | null;
}

export interface RichTextQuote {
  spans: RichTextSpan[];
  children: RichTextBlock[];
}

export interface RichTextBulletedListItem {
  spans: RichTextSpan[];
  children: RichTextBlock[];
}

export interface RichTextNumberedListItem {
  spans: RichTextSpan[];
  children: RichTextBlock[];
}

export interface RichTextHeading {
  level: HeadingLevel;
  spans: RichTextSpan[];
}

export type HeadingLevel = "H1" | "H2" | "H3";

export type RichTextBlockType =
  | "Paragraph"
  | "CodeBlock"
  | "Quote"
  | "BulletedListItem"
  | "NumberedListItem"
  | "Heading";

export type RichTextSpan = {
  annotations: RichTextAnnotations;
} & RichTextSpanContent;

export type RichTextSpanContent =
  | { content_type: "Text"; content: RichTextText }
  | { content_type: "Mention"; content: RichTextMention };

export interface RichTextText {
  text: string;
  link?: string | null;
}

export interface RichTextMention {
  handle: Handle;
}

export type RichTextSpanContentType = "Text" | "Mention";

export interface RichTextAnnotations {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strikethrough: boolean;
  code: boolean;
}

export type CodeLanguage =
  | "Bash"
  | "C"
  | "Cpp"
  | "Csharp"
  | "Css"
  | "Dart"
  | "Diff"
  | "Dockerfile"
  | "Go"
  | "Graphql"
  | "Html"
  | "Java"
  | "Javascript"
  | "Json"
  | "Kotlin"
  | "Markdown"
  | "Php"
  | "Protobuf"
  | "Python"
  | "Ruby"
  | "Rust"
  | "Sql"
  | "Swift"
  | "Toml"
  | "Typescript"
  | "Xml"
  | "Yaml";
