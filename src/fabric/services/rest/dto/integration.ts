import { z } from "zod";
import type {
  IntegrationPlatform,
  IntegrationSettings,
} from "../../../domains/workspace/integration.js";
import type { ContactChannelRole } from "../../../domains/workspace/contact_channel.js";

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

export const ContactChannelRoleSchema = z.enum(["Owner", "Editor", "Viewer"]);

export const IntegrationChannelAssignmentSchema = z.object({
  id: z.string().min(1, "Channel ID is required"),
  role: ContactChannelRoleSchema,
});

export type IntegrationChannelAssignment = {
  id: string;
  role: ContactChannelRole;
};

/**
 * REST response shape returned by `GET/POST/PATCH /integrations`.
 */
export type RestIntegration = {
  id: string;
  workspace_id: string;
  platform: IntegrationPlatform;
  first_contact_at?: string | null;
  is_active: boolean;
  channels: IntegrationChannelAssignment[];
  created_at: string;
  updated_at: string;
} & IntegrationSettings;

export const CreateIntegrationRequestSchema = z.discriminatedUnion("platform", [
  z.object({
    platform: z.literal("WhatsApp"),
    is_active: z.boolean().optional(),
    settings_type: z.literal("WhatsApp").optional(),
    settings: WhatsAppSettingsSchema,
    channels: z.array(IntegrationChannelAssignmentSchema).optional(),
  }),
  z.object({
    platform: z.literal("Notion"),
    is_active: z.boolean().optional(),
    settings_type: z.literal("Notion").optional(),
    settings: NotionSettingsSchema,
    channels: z.array(IntegrationChannelAssignmentSchema).optional(),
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
  channels: z.array(IntegrationChannelAssignmentSchema).optional(),
});

export type UpdateIntegrationRequest = z.infer<
  typeof UpdateIntegrationRequestSchema
>;
