import { z } from "zod";

export const CreateKnowledgeSourceChannelRequestSchema = z.object({
  knowledge_source_id: z.string().min(1),
  channel_id: z.string().min(1),
});

export type CreateKnowledgeSourceChannelRequest = z.infer<
  typeof CreateKnowledgeSourceChannelRequestSchema
>;
