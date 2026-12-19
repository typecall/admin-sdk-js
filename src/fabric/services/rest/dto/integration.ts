import { z } from "zod";
import type {
  IntegrationPlatform,
  WhatsAppSettings,
} from "../../../domains/workspace/integration.js";
import type { ContactChannelRole } from "../../../domains/workspace/contact_channel.js";

export const IntegrationPlatformSchema = z.enum(["WhatsApp"]);

export const WhatsAppSettingsSchema = z.object({
  waba_id: z.string().min(1, "WABA ID is required"),
  access_token: z.string().min(1, "Access token is required"),
  verify_token: z.string().min(1, "Verify token is required"),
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
export interface RestIntegration {
  id: string;
  workspace_id: string;
  platform: IntegrationPlatform;
  first_contact_at?: string | null;
  is_active: boolean;
  settings: WhatsAppSettings;
  channels: IntegrationChannelAssignment[];
  created_at: string;
  updated_at: string;
}

export const CreateIntegrationRequestSchema = z.object({
  platform: IntegrationPlatformSchema,
  is_active: z.boolean().optional(),
  settings: WhatsAppSettingsSchema,
  channels: z.array(IntegrationChannelAssignmentSchema).optional(),
});

export type CreateIntegrationRequest = z.infer<
  typeof CreateIntegrationRequestSchema
>;

export const UpdateIntegrationRequestSchema = z.object({
  is_active: z.boolean().optional(),
  settings: WhatsAppSettingsSchema.partial().optional(),
  channels: z.array(IntegrationChannelAssignmentSchema).optional(),
});

export type UpdateIntegrationRequest = z.infer<
  typeof UpdateIntegrationRequestSchema
>;
