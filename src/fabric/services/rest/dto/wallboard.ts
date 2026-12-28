import { z } from "zod";

export const WallboardThemeSchema = z.enum(["Dark", "Light", "System"]);

export const WallboardTimeRangeSchema = z.enum([
  "Today",
  "ThisWeek",
  "ThisMonth",
]);

export const WallboardCallMetricSchema = z.enum([
  "TotalCalls",
  "AnsweredCalls",
  "UnansweredCalls",
  "TotalTalkTime",
  "AverageTalkTime",
  "AverageAnswerTime",
  "MaxAnswerTime",
  "AnswerRate",
]);

export const WallboardCallCategorySchema = z.enum([
  "Incoming",
  "Outgoing",
  "Team",
]);

export const WallboardCallOutcomeSchema = z.enum([
  "Answered",
  "Busy",
  "DoNotDisturb",
  "Abandoned",
  "Missed",
  "NotConnected",
  "Voicemail",
  "Unreachable",
]);

export const WallboardCallFilterSchema = z.object({
  categories: z.array(WallboardCallCategorySchema),
  outcomes: z.array(WallboardCallOutcomeSchema),
  tag_ids: z.array(z.string().min(1)),
});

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

export const WallboardCallMetricWidgetSchema = z.object({
  id: z.string().min(1),
  layout: WallboardWidgetLayoutSchema,
  title: z.string().max(255).nullable().optional(),
  metric: WallboardCallMetricSchema,
  filter: WallboardCallFilterSchema.nullable().optional(),
  time_range: WallboardTimeRangeSchema.nullable().optional(),
});

export const WallboardMemberLeaderboardWidgetSchema = z.object({
  id: z.string().min(1),
  layout: WallboardWidgetLayoutSchema,
  title: z.string().max(255).nullable().optional(),
  metric: WallboardCallMetricSchema,
  filter: WallboardCallFilterSchema.nullable().optional(),
  time_range: WallboardTimeRangeSchema.nullable().optional(),
  limit: z.number().int().min(1).max(50),
});

export const WallboardWidgetSchema = z.discriminatedUnion("widget_type", [
  z.object({
    widget_type: z.literal("CallMetric"),
    widget: WallboardCallMetricWidgetSchema,
  }),
  z.object({
    widget_type: z.literal("MemberLeaderboard"),
    widget: WallboardMemberLeaderboardWidgetSchema,
  }),
]);

export const CreateWallboardRequestSchema = z.object({
  name: z.string().min(1, "Name is required").max(255),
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
