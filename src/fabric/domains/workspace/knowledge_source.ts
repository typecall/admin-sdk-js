// DO NOT EDIT — auto-generated

import type { EntityDeleted } from "../../common/entity.js";
import type { RichTextDocument } from "../../common/rich_text.js";

export type KnowledgeSourceStatus = "Draft" | "Published" | "Unpublished";

export type KnowledgeSourceAudience = "CustomerAnswers" | "TeamOnly";

export type KnowledgeSourceSyncFrequency = "Manual" | "Hourly" | "Daily" | "Weekly";

export type KnowledgeSourceContentType = "Article" | "Website" | "Notion" | "File";

export interface KnowledgeSourceArticle {
  document: RichTextDocument;
}

export interface KnowledgeSourceWebsitePage {
  id: string;
  url: string;
  path: string;
  title: string;
  markdown: string;
  last_synced_at?: string | null;
}

export interface KnowledgeSourceWebsite {
  url: string;
  pages: KnowledgeSourceWebsitePage[];
}

export interface KnowledgeSourceNotionPage {
  external_page_id: string;
  title: string;
  page_path: string;
  markdown: string;
  last_synced_at?: string | null;
}

export interface KnowledgeSourceNotion {
  integration_id: string;
  pages: KnowledgeSourceNotionPage[];
}

export interface KnowledgeSourceFile {
  path: string;
  filename: string;
  mime_type: string;
  size_bytes: number;
  markdown: string;
}

export type KnowledgeSourceContent =
  | { content_type: "Article"; content: KnowledgeSourceArticle }
  | { content_type: "Website"; content: KnowledgeSourceWebsite }
  | { content_type: "Notion"; content: KnowledgeSourceNotion }
  | { content_type: "File"; content: KnowledgeSourceFile };

export type KnowledgeSource = {
  id: string;
  workspace_id: string;
  parent_id?: string | null;
  position: number;
  name: string;
  status: KnowledgeSourceStatus;
  audience: KnowledgeSourceAudience;
  sync_frequency: KnowledgeSourceSyncFrequency;
  last_synced_at?: string | null;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
} & KnowledgeSourceContent;

export type KnowledgeSourceEvent =
  | { event_type: "Upserted"; payload: KnowledgeSource }
  | { event_type: "Deleted"; payload: EntityDeleted };

export type KnowledgeSourceEventType = "Upserted" | "Deleted";
