import { z } from "zod";

export const WallboardThemeSchema = z.enum(["Dark", "Light", "System"]);

export const WallboardTimeRangeSchema = z.enum(["Today"]);

export const WallboardWidgetLayoutSchema = z
  .object({
    x: z.number().int().min(0).max(11),
    y: z.number().int().min(0),
    w: z.number().int().min(1).max(12),
    h: z.number().int().min(1),
  })
  .refine((layout) => layout.x + layout.w <= 12, {
    message: "Layout x + w cannot exceed 12 columns",
    path: ["w"],
  });

export const WallboardTotalCallsWidgetSchema = z.object({
  id: z.string().min(1),
  layout: WallboardWidgetLayoutSchema,
});

export const WallboardWidgetSchema = z.discriminatedUnion("widget_type", [
  z.object({
    widget_type: z.literal("TotalCalls"),
    widget: WallboardTotalCallsWidgetSchema,
  }),
]);

export const CreateWallboardRequestSchema = z.object({
  name: z.string().min(1, "Name is required").max(255),
  channel_ids: z.array(z.string().uuid()).min(1, "At least one channel is required"),
  timezone: z.string().min(1, "Timezone is required"),
  theme: WallboardThemeSchema.optional(),
  time_range: WallboardTimeRangeSchema.optional(),
  widgets: z.array(WallboardWidgetSchema).optional(),
});

export type CreateWallboardRequest = z.infer<
  typeof CreateWallboardRequestSchema
>;

export const UpdateWallboardRequestSchema =
  CreateWallboardRequestSchema.partial();

export type UpdateWallboardRequest = z.infer<
  typeof UpdateWallboardRequestSchema
>;
