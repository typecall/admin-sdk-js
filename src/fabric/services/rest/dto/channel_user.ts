import { z } from "zod";

export const ChannelUserRoleSchema = z.enum(["Manager", "Member", "Guest"]);

export const CreateChannelUserRequestSchema = z.object({
  channel_id: z.string().min(1),
  user_id: z.string().min(1),
  role: ChannelUserRoleSchema.optional(),
});

export type CreateChannelUserRequest = z.infer<
  typeof CreateChannelUserRequestSchema
>;

export const UpdateChannelUserRequestSchema = z.object({
  role: ChannelUserRoleSchema.optional(),
});

export type UpdateChannelUserRequest = z.infer<
  typeof UpdateChannelUserRequestSchema
>;
