import { z } from "zod";
import type { Handle } from "../../../common/handle.js";
import type {
  EndCallSettings,
  ForwardCallSettings,
  SendToVoicemailSettings,
  UserRedirectAction,
} from "../../../domains/workspace/user.js";

export const UserRoleSchema = z.enum(["Owner", "Admin", "Member", "Guest"]);

export const UserAvailabilitySchema = z.enum([
  "Available",
  "Busy",
  "DoNotDisturb",
  "BeRightBack",
  "AppearAway",
  "AppearOffline",
]);

export const UserRedirectActionTypeSchema = z.enum([
  "EndCall",
  "SendToVoicemail",
  "ForwardCall",
]);

export const EndCallSettingsSchema = z.object({
  play_greeting: z.boolean(),
  prompt_id: z.string().nullable().optional(),
});

export const SendToVoicemailSettingsSchema = z.object({
  play_greeting: z.boolean(),
  prompt_id: z.string().nullable().optional(),
});

export const ForwardCallSettingsSchema = z.object({
  play_greeting: z.boolean(),
  dst_handle: z.custom<Handle>().nullable().optional(),
  prompt_id: z.string().nullable().optional(),
});

export const UserRedirectActionPayloadSchema = z.union([
  ForwardCallSettingsSchema,
  SendToVoicemailSettingsSchema,
  EndCallSettingsSchema,
]);

export type UserRedirectActionPayload =
  EndCallSettings | SendToVoicemailSettings | ForwardCallSettings;

export const CreateUserRequestSchema = z.object({
  first_name: z.string().min(1, "First name is required"),
  last_name: z.string().min(1, "Last name is required"),
  email: z.email("Invalid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .optional(),
  role: UserRoleSchema,
  display_name: z.string().nullable().optional(),
  job_title: z.string().max(255).nullable().optional(),
  is_active: z.boolean().optional(),
  extension: z.string().nullable().optional(),
  avatar_path: z.string().nullable().optional(),
  avatar_hash: z.string().nullable().optional(),
  availability: UserAvailabilitySchema.optional(),
  ring_duration_ms: z.number().int().min(0).optional(),
  redirect_action_type: UserRedirectActionTypeSchema.optional(),
  redirect_action: z
    .union([UserRedirectActionPayloadSchema, z.custom<UserRedirectAction>()])
    .optional(),
  default_channel_number_id: z.string().nullable().optional(),
});

export type CreateUserRequest = z.infer<typeof CreateUserRequestSchema>;

export const UpdateUserRequestSchema = CreateUserRequestSchema.partial();
export type UpdateUserRequest = z.infer<typeof UpdateUserRequestSchema>;
