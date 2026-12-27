import { z } from "zod";
import type { WebWidgetStatus } from "../../../domains/workspace/web_widget.js";

export const WebWidgetStatusSchema = z.enum(["Draft", "Live", "Paused"]);

export const WebWidgetPositionSchema = z.enum(["BottomLeft", "BottomRight"]);

export const WebWidgetAvailabilityTypeSchema = z.enum([
  "AlwaysAvailable",
  "UseBusinessHours",
]);

export const WebWidgetOfflineBehaviorTypeSchema = z.enum([
  "HideWidget",
  "ShowOfflineNotice",
  "CollectMessage",
]);

export const WebWidgetOfflineBehaviorHideWidgetSchema = z.object({});

export const WebWidgetOfflineBehaviorShowOfflineNoticeSchema = z.object({
  message: z.string().nullable().optional(),
});

export const WebWidgetOfflineBehaviorCollectMessageSchema = z.object({
  message: z.string().nullable().optional(),
  channel_id: z.string().uuid().nullable().optional(),
});

export const WebWidgetOfflineBehaviorInputSchema = z.discriminatedUnion(
  "offline_behavior_type",
  [
    z.object({
      offline_behavior_type: z.literal("HideWidget"),
      offline_behavior: WebWidgetOfflineBehaviorHideWidgetSchema.optional(),
    }),
    z.object({
      offline_behavior_type: z.literal("ShowOfflineNotice"),
      offline_behavior: WebWidgetOfflineBehaviorShowOfflineNoticeSchema,
    }),
    z.object({
      offline_behavior_type: z.literal("CollectMessage"),
      offline_behavior: WebWidgetOfflineBehaviorCollectMessageSchema,
    }),
  ],
);

export const WebWidgetAvailabilityAlwaysAvailableSchema = z.object({});

export const WebWidgetAvailabilityUseBusinessHoursSchema = z
  .object({
    business_hours_id: z.string().uuid(),
  })
  .and(WebWidgetOfflineBehaviorInputSchema);

export const WebWidgetAvailabilityInputSchema = z.union([
  z.object({
    availability_type: z.literal("AlwaysAvailable"),
    availability: WebWidgetAvailabilityAlwaysAvailableSchema.optional(),
  }),
  z.object({
    availability_type: z.literal("UseBusinessHours"),
    availability: WebWidgetAvailabilityUseBusinessHoursSchema,
  }),
]);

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
  availability_type: WebWidgetAvailabilityTypeSchema.optional(),
  availability: z
    .union([
      WebWidgetAvailabilityAlwaysAvailableSchema,
      WebWidgetAvailabilityUseBusinessHoursSchema,
    ])
    .optional(),
});

export type CreateWebWidgetRequest = z.infer<
  typeof CreateWebWidgetRequestSchema
>;

export const UpdateWebWidgetRequestSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  allowed_origins: z.array(z.string().min(1)).optional(),
  features: WebWidgetFeaturesInputSchema.optional(),
  appearance: WebWidgetAppearanceInputSchema.partial().optional(),
  availability_type: WebWidgetAvailabilityTypeSchema.optional(),
  availability: z
    .union([
      WebWidgetAvailabilityAlwaysAvailableSchema,
      WebWidgetAvailabilityUseBusinessHoursSchema,
    ])
    .optional(),
});

export type UpdateWebWidgetRequest = z.infer<
  typeof UpdateWebWidgetRequestSchema
>;

export interface ListWebWidgetsParams {
  search?: string;
  status?: WebWidgetStatus;
  feature?: "chat" | "calling";
}
