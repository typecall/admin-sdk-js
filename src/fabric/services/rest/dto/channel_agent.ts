import { z } from "zod";

export const ChannelAgentSettingsVoiceSchema = z.object({
  allow_handoff: z.boolean().optional(),
});

export const ChannelAgentSettingsMessagesSchema = z.object({
  is_enabled: z.boolean().optional(),
  business_hours_id: z.string().uuid().nullable().optional(),
  handoff_on_customer_request: z.boolean().optional(),
  handoff_on_low_confidence: z.boolean().optional(),
});

export const CreateChannelAgentRequestSchema = z.object({
  channel_id: z.string().min(1),
  agent_id: z.string().min(1),
  is_active: z.boolean().optional(),
  instructions: z.string().nullable().optional(),
  instructions_voice: z.string().nullable().optional(),
  instructions_messages: z.string().nullable().optional(),
  settings_voice: ChannelAgentSettingsVoiceSchema.nullable().optional(),
  settings_messages: ChannelAgentSettingsMessagesSchema.nullable().optional(),
});

export type CreateChannelAgentRequest = z.infer<
  typeof CreateChannelAgentRequestSchema
>;

export const UpdateChannelAgentRequestSchema = z.object({
  is_active: z.boolean().optional(),
  instructions: z.string().nullable().optional(),
  instructions_voice: z.string().nullable().optional(),
  instructions_messages: z.string().nullable().optional(),
  settings_voice: ChannelAgentSettingsVoiceSchema.nullable().optional(),
  settings_messages: ChannelAgentSettingsMessagesSchema.nullable().optional(),
});

export type UpdateChannelAgentRequest = z.infer<
  typeof UpdateChannelAgentRequestSchema
>;
