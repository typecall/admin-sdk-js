import { z } from "zod";
import type { WebWidgetStatus } from "../../../domains/workspace/web_widget.js";

export const WebWidgetStatusSchema = z.enum(["Draft", "Live", "Paused"]);

export const WebWidgetPositionSchema = z.enum(["BottomLeft", "BottomRight"]);

export const WebWidgetChatFeatureInputSchema = z.object({
  enabled: z.boolean().optional(),
  channel_id: z.string().uuid().nullable().optional(),
  welcome_message: z.string().nullable().optional(),
});

export const WebWidgetCallingFeatureInputSchema = z.object({
  enabled: z.boolean().optional(),
  phone_number_id: z.string().uuid().nullable().optional(),
});

export const WebWidgetFeaturesInputSchema = z.object({
  chat: WebWidgetChatFeatureInputSchema.optional(),
  calling: WebWidgetCallingFeatureInputSchema.optional(),
});

export const WebWidgetAppearanceInputSchema = z.object({
  accent_color: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Accent color must be a 6-digit hex color")
    .optional(),
  company_name: z.string().min(1, "Company name is required").max(255),
  header_title: z.string().max(255).nullable().optional(),
  header_subtitle: z.string().max(255).nullable().optional(),
  launcher_label: z.string().min(1, "Launcher label is required").max(255),
  position: WebWidgetPositionSchema.optional(),
});

export const CreateWebWidgetRequestSchema = z.object({
  name: z.string().min(1, "Name is required").max(255),
  allowed_origins: z.array(z.string().min(1)).optional(),
  features: WebWidgetFeaturesInputSchema.optional(),
  appearance: WebWidgetAppearanceInputSchema,
});

export type CreateWebWidgetRequest = z.infer<
  typeof CreateWebWidgetRequestSchema
>;

export const UpdateWebWidgetRequestSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  allowed_origins: z.array(z.string().min(1)).optional(),
  features: WebWidgetFeaturesInputSchema.optional(),
  appearance: WebWidgetAppearanceInputSchema.partial().optional(),
});

export type UpdateWebWidgetRequest = z.infer<
  typeof UpdateWebWidgetRequestSchema
>;

export interface ListWebWidgetsParams {
  search?: string;
  status?: WebWidgetStatus;
  feature?: "chat" | "calling";
}
