import { z } from "zod";

export const ContactChannelRoleSchema = z.enum(["Owner", "Editor", "Viewer"]);

export const CreateIntegrationChannelRequestSchema = z.object({
  integration_id: z.string().min(1),
  channel_id: z.string().min(1),
  role: ContactChannelRoleSchema,
});

export type CreateIntegrationChannelRequest = z.infer<
  typeof CreateIntegrationChannelRequestSchema
>;

export const UpdateIntegrationChannelRequestSchema = z.object({
  role: ContactChannelRoleSchema.optional(),
});

export type UpdateIntegrationChannelRequest = z.infer<
  typeof UpdateIntegrationChannelRequestSchema
>;
