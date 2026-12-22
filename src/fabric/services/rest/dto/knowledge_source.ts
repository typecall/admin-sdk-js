import { z } from "zod";
import type { RichTextDocument } from "../../../common/rich_text.js";
import type {
  KnowledgeSourceContentType,
  KnowledgeSourceStatus,
} from "../../../domains/workspace/knowledge_source.js";

export const KnowledgeSourceStatusSchema = z.enum([
  "Draft",
  "Published",
  "Unpublished",
]);

export const KnowledgeSourceAudienceSchema = z.enum([
  "CustomerAnswers",
  "TeamOnly",
]);

export const KnowledgeSourceSyncFrequencySchema = z.enum([
  "Manual",
  "Hourly",
  "Daily",
  "Weekly",
]);

export const KnowledgeSourceContentTypeSchema = z.enum([
  "Article",
  "Website",
  "Notion",
  "File",
]);

export const KnowledgeSourceArticleContentSchema = z.object({
  document: z.custom<RichTextDocument>(
    (val) => typeof val === "object" && val !== null && Array.isArray((val as RichTextDocument).blocks),
    "A valid RichTextDocument is required",
  ),
});

export const KnowledgeSourceWebsitePageInputSchema = z.object({
  id: z.string().min(1),
  url: z.string().min(1),
  path: z.string().min(1),
  title: z.string(),
  markdown: z.string(),
  last_synced_at: z.string().nullable().optional(),
});

export const KnowledgeSourceWebsiteContentSchema = z.object({
  url: z.string().url("A valid public HTTP/HTTPS URL is required"),
  pages: z.array(KnowledgeSourceWebsitePageInputSchema).optional(),
});

export const KnowledgeSourceNotionPageInputSchema = z.object({
  external_page_id: z.string().min(1),
  title: z.string(),
  page_path: z.string(),
  markdown: z.string(),
  last_synced_at: z.string().nullable().optional(),
});

export const KnowledgeSourceNotionContentSchema = z.object({
  integration_id: z.string().min(1, "Notion integration ID is required"),
  pages: z.array(KnowledgeSourceNotionPageInputSchema).optional(),
});

export const KnowledgeSourceFileContentSchema = z.object({
  path: z.string().min(1),
  filename: z.string().min(1),
  mime_type: z.string().min(1),
  size_bytes: z.number().int().min(0),
  markdown: z.string(),
});

const BaseCreateKnowledgeSourceFields = {
  name: z.string().min(1, "Name is required").max(255),
  status: KnowledgeSourceStatusSchema.optional(),
  audience: KnowledgeSourceAudienceSchema.optional(),
  sync_frequency: KnowledgeSourceSyncFrequencySchema.optional(),
  parent_id: z.string().uuid().nullable().optional(),
  position: z.number().int().min(0).optional(),
  channel_ids: z.array(z.string().uuid()).optional(),
};

export const CreateKnowledgeSourceRequestSchema = z.discriminatedUnion(
  "content_type",
  [
    z.object({
      ...BaseCreateKnowledgeSourceFields,
      content_type: z.literal("Article"),
      content: KnowledgeSourceArticleContentSchema,
    }),
    z.object({
      ...BaseCreateKnowledgeSourceFields,
      content_type: z.literal("Website"),
      content: KnowledgeSourceWebsiteContentSchema,
    }),
    z.object({
      ...BaseCreateKnowledgeSourceFields,
      content_type: z.literal("Notion"),
      content: KnowledgeSourceNotionContentSchema,
    }),
    z.object({
      ...BaseCreateKnowledgeSourceFields,
      content_type: z.literal("File"),
      content: KnowledgeSourceFileContentSchema,
    }),
  ],
);

export type CreateKnowledgeSourceRequest = z.infer<
  typeof CreateKnowledgeSourceRequestSchema
>;

export const UpdateKnowledgeSourceRequestSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  status: KnowledgeSourceStatusSchema.optional(),
  audience: KnowledgeSourceAudienceSchema.optional(),
  sync_frequency: KnowledgeSourceSyncFrequencySchema.optional(),
  parent_id: z.string().uuid().nullable().optional(),
  position: z.number().int().min(0).optional(),
  content: z
    .union([
      KnowledgeSourceArticleContentSchema,
      KnowledgeSourceWebsiteContentSchema,
      KnowledgeSourceNotionContentSchema,
      KnowledgeSourceFileContentSchema,
    ])
    .optional(),
  channel_ids: z.array(z.string().uuid()).optional(),
});

export type UpdateKnowledgeSourceRequest = z.infer<
  typeof UpdateKnowledgeSourceRequestSchema
>;

export interface ListKnowledgeSourcesParams {
  search?: string;
  content_types?: KnowledgeSourceContentType[];
  statuses?: KnowledgeSourceStatus[];
  channel_ids?: string[];
  parent_id?: string | null;
}

export const DiscoverWebsiteRequestSchema = z.object({
  url: z.string().url("A valid public HTTP/HTTPS URL is required"),
});

export type DiscoverWebsiteRequest = z.infer<
  typeof DiscoverWebsiteRequestSchema
>;

export interface DiscoveredWebsitePage {
  title: string;
  path: string;
  url: string;
}

export interface DiscoverWebsiteResponse {
  base_url: string;
  pages: DiscoveredWebsitePage[];
}
