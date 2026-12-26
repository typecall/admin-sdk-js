import { z } from "zod";

export const CreateWallboardChannelRequestSchema = z.object({
  wallboard_id: z.string().min(1),
  channel_id: z.string().min(1),
});

export type CreateWallboardChannelRequest = z.infer<
  typeof CreateWallboardChannelRequestSchema
>;
