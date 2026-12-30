import { z } from "zod";
import type { Handle } from "../../../common/handle.js";
import type { LanguageCode } from "../../../common/language.js";
import type { DateFormat } from "../../../common/user.js";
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
  email: z.email("Invalid email address"),
  role: UserRoleSchema,
  has_paid_seat: z.boolean().optional(),
  first_name: z.string().max(255).nullable().optional(),
  last_name: z.string().max(255).nullable().optional(),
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
  quote_token: z.string().nullable().optional(),
});

export type CreateUserRequest = z.infer<typeof CreateUserRequestSchema>;

export interface PartialNotificationChannelPreference {
  in_app?: boolean;
  email?: boolean;
}

export interface PartialConsoleNotificationPreferences {
  access?: PartialNotificationChannelPreference;
  workspace?: PartialNotificationChannelPreference;
}

export interface PartialNotificationPreferences {
  console?: PartialConsoleNotificationPreferences;
}

export interface PartialUserPreferences {
  language?: LanguageCode | null;
  date_format?: DateFormat | null;
  notifications?: PartialNotificationPreferences;
}

export const PartialUserPreferencesSchema = z.object({
  language: z.custom<LanguageCode>().nullable().optional(),
  date_format: z
    .enum(["DayMonthYear", "MonthDayYear", "YearMonthDay"])
    .nullable()
    .optional(),
  notifications: z
    .object({
      console: z
        .object({
          access: z
            .object({
              in_app: z.boolean().optional(),
              email: z.boolean().optional(),
            })
            .optional(),
          workspace: z
            .object({
              in_app: z.boolean().optional(),
              email: z.boolean().optional(),
            })
            .optional(),
        })
        .optional(),
    })
    .optional(),
});

export const UpdateUserRequestSchema = CreateUserRequestSchema.partial().extend(
  {
    preferences: PartialUserPreferencesSchema.optional(),
  },
);
export type UpdateUserRequest = z.infer<typeof UpdateUserRequestSchema>;

export type UserLookupMatchType =
  | "already_active"
  | "already_invited"
  | "previously_removed"
  | "existing_account"
  | "new_user";

export interface UserLookupAccountSummary {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
}

export interface UserLookupResponse {
  match_type: UserLookupMatchType;
  is_managed_domain: boolean;
  blocked_by_domain_policy: boolean;
  member_id: string | null;
  invitation_id: string | null;
  account: UserLookupAccountSummary | null;
  suggested_extension: string;
}

export const RestoreUserAccessRequestSchema = z.object({
  extension: z.string().min(1, "Extension is required").max(32),
  quote_token: z.string().nullable().optional(),
});

export type RestoreUserAccessRequest = z.infer<
  typeof RestoreUserAccessRequestSchema
>;
