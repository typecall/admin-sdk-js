import { z } from "zod";
import type {
  IntegrationPlatform,
  IntegrationSettings,
} from "../../../domains/workspace/integration.js";

export const IntegrationPlatformSchema = z.enum(["WhatsApp", "Notion"]);

export const IntegrationSettingsTypeSchema = z.enum(["WhatsApp", "Notion"]);

export const WhatsAppSettingsSchema = z.object({
  waba_id: z.string().min(1, "WABA ID is required"),
  access_token: z.string().min(1, "Access token is required"),
  verify_token: z.string().min(1, "Verify token is required"),
});

export const NotionSettingsSchema = z.object({
  workspace_id: z.string().min(1, "Notion workspace ID is required"),
  bot_id: z.string().min(1, "Notion bot ID is required"),
  access_token: z.string().min(1, "Access token is required"),
  workspace_name: z.string().nullable().optional(),
  refresh_token: z.string().nullable().optional(),
});

/**
 * REST response shape returned by `GET/POST/PATCH /integrations`.
 */
export type RestIntegration = {
  id: string;
  workspace_id: string;
  platform: IntegrationPlatform;
  first_contact_at?: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
} & IntegrationSettings;

export const CreateIntegrationRequestSchema = z.discriminatedUnion("platform", [
  z.object({
    platform: z.literal("WhatsApp"),
    is_active: z.boolean().optional(),
    settings_type: z.literal("WhatsApp").optional(),
    settings: WhatsAppSettingsSchema,
  }),
  z.object({
    platform: z.literal("Notion"),
    is_active: z.boolean().optional(),
    settings_type: z.literal("Notion").optional(),
    settings: NotionSettingsSchema,
  }),
]);

export type CreateIntegrationRequest = z.infer<
  typeof CreateIntegrationRequestSchema
>;

export const UpdateIntegrationRequestSchema = z.object({
  is_active: z.boolean().optional(),
  settings_type: IntegrationSettingsTypeSchema.optional(),
  settings: z
    .union([WhatsAppSettingsSchema.partial(), NotionSettingsSchema.partial()])
    .optional(),
});

export type UpdateIntegrationRequest = z.infer<
  typeof UpdateIntegrationRequestSchema
>;

export const ConnectNotionIntegrationRequestSchema = z.object({
  code: z.string().min(1, "Authorization code is required"),
  redirect_uri: z.string().url("Valid redirect URI is required"),
});

export type ConnectNotionIntegrationRequest = z.infer<
  typeof ConnectNotionIntegrationRequestSchema
>;

export const NotionPageSchema = z.object({
  external_page_id: z.string(),
  title: z.string(),
  page_path: z.string(),
  already_linked: z.boolean(),
});

export type NotionPage = z.infer<typeof NotionPageSchema>;

export const ListNotionPagesResponseSchema = z.object({
  workspace_name: z.string().nullable().optional(),
  pages: z.array(NotionPageSchema),
});

export type ListNotionPagesResponse = z.infer<
  typeof ListNotionPagesResponseSchema
>;

export interface ListNotionPagesParams {
  search?: string;
}
