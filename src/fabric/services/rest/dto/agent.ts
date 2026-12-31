import { z } from "zod";

export const AgentRoleSchema = z.enum(["Analyst", "Coach", "Operator"]);

export const AgentResponseStyleSchema = z.enum(["Direct", "Warm", "Formal"]);

export const GenderSchema = z.enum(["Female", "Male"]);

export const CreateAgentRequestSchema = z.object({
  name: z.string().min(1, "Name is required").max(255),
  description: z.string().nullable().optional(),
  role: AgentRoleSchema,
  is_active: z.boolean().optional(),
  avatar_path: z.string().max(255).nullable().optional(),
  avatar_hash: z.string().max(255).nullable().optional(),
  icon: z.string().max(255).nullable().optional(),
  language_codes: z.array(z.string()).optional(),
  gender: GenderSchema.nullable().optional(),
  response_style: AgentResponseStyleSchema.optional(),
  instructions: z.string().min(1, "Instructions are required"),
  tools: z.array(z.record(z.string(), z.unknown())).optional(),
});

export type CreateAgentRequest = z.infer<typeof CreateAgentRequestSchema>;

export const UpdateAgentRequestSchema = CreateAgentRequestSchema.partial();

export type UpdateAgentRequest = z.infer<typeof UpdateAgentRequestSchema>;

export const SuggestAgentInstructionsRequestSchema = z.object({
  current_instructions: z
    .string()
    .min(1, "Current instructions are required")
    .max(10000),
  channel_id: z.string().uuid().nullable().optional(),
});

export type SuggestAgentInstructionsRequest = z.infer<
  typeof SuggestAgentInstructionsRequestSchema
>;

export interface SuggestAgentInstructionsResponse {
  suggested_instructions: string;
}

export const AskAgentRequestSchema = z.object({
  question: z.string().min(1, "Question is required").max(4000),
  conversation_id: z.string().uuid().nullable().optional(),
  channel_id: z.string().uuid().nullable().optional(),
});

export type AskAgentRequest = z.infer<typeof AskAgentRequestSchema>;

export interface AskAgentResponse {
  conversation_id: string;
  message_id: string;
}

export interface AgentTestSource {
  id: string;
  title: string;
}

export type AgentTestStatus =
  "started" | "reasoning" | "tool_calling" | "streaming" | "failed";
