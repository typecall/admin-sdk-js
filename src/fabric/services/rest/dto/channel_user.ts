import { z } from "zod";

export const ConversationUserRoleSchema = z.enum(["Admin", "Member", "Guest"]);

export const CreateChannelUserRequestSchema = z.object({
  channel_id: z.string().min(1),
  user_id: z.string().min(1),
  role: ConversationUserRoleSchema.optional(),
});

export type CreateChannelUserRequest = z.infer<
  typeof CreateChannelUserRequestSchema
>;

export const UpdateChannelUserRequestSchema = z.object({
  role: ConversationUserRoleSchema.optional(),
});

export type UpdateChannelUserRequest = z.infer<
  typeof UpdateChannelUserRequestSchema
>;
