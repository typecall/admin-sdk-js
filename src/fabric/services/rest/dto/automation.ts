import { z } from "zod";
import type {
  AutomationLog,
  AutomationLogStatus,
} from "../../../domains/workspace/automation_log.js";

export const AutomationTriggerEventSchema = z.enum([
  "ChannelUpserted",
  "CallLogCreated",
]);

export const AutomationFilterGroupMatchSchema = z.enum(["All", "Any"]);

export const AutomationFilterValuePayloadSchema = z.object({
  field: z.string().min(1),
  value: z.string(),
});

export const AutomationFilterValuesPayloadSchema = z.object({
  field: z.string().min(1),
  values: z.array(z.string()),
});

export const AutomationFilterFieldPayloadSchema = z.object({
  field: z.string().min(1),
});

export const AutomationFilterSchema = z.discriminatedUnion("filter_type", [
  z.object({
    filter_type: z.literal("Is"),
    filter: AutomationFilterValuePayloadSchema,
  }),
  z.object({
    filter_type: z.literal("IsNot"),
    filter: AutomationFilterValuePayloadSchema,
  }),
  z.object({
    filter_type: z.literal("ContainsText"),
    filter: AutomationFilterValuePayloadSchema,
  }),
  z.object({
    filter_type: z.literal("StartsWith"),
    filter: AutomationFilterValuePayloadSchema,
  }),
  z.object({
    filter_type: z.literal("EndsWith"),
    filter: AutomationFilterValuePayloadSchema,
  }),
  z.object({
    filter_type: z.literal("In"),
    filter: AutomationFilterValuesPayloadSchema,
  }),
  z.object({
    filter_type: z.literal("NotIn"),
    filter: AutomationFilterValuesPayloadSchema,
  }),
  z.object({
    filter_type: z.literal("IncludesAny"),
    filter: AutomationFilterValuesPayloadSchema,
  }),
  z.object({
    filter_type: z.literal("IncludesAll"),
    filter: AutomationFilterValuesPayloadSchema,
  }),
  z.object({
    filter_type: z.literal("ExcludesAll"),
    filter: AutomationFilterValuesPayloadSchema,
  }),
  z.object({
    filter_type: z.literal("IsTrue"),
    filter: AutomationFilterFieldPayloadSchema,
  }),
  z.object({
    filter_type: z.literal("IsFalse"),
    filter: AutomationFilterFieldPayloadSchema,
  }),
  z.object({
    filter_type: z.literal("IsEmpty"),
    filter: AutomationFilterFieldPayloadSchema,
  }),
  z.object({
    filter_type: z.literal("IsNotEmpty"),
    filter: AutomationFilterFieldPayloadSchema,
  }),
]);

export const AutomationFilterGroupSchema = z.object({
  match: AutomationFilterGroupMatchSchema,
  filters: z.array(AutomationFilterSchema),
});

export const AutomationHttpActionMethodSchema = z.enum([
  "Post",
  "Put",
  "Patch",
  "Get",
  "Delete",
]);

export const AutomationHttpActionSchema = z.object({
  url: z.string().min(1, "URL is required"),
  method: AutomationHttpActionMethodSchema,
  headers: z.record(z.string(), z.string()).optional(),
});

export const AutomationFreshdeskActionSchema = z.object({
  integration_id: z.string().min(1, "Integration ID is required"),
});

export const AutomationActionSchema = z.discriminatedUnion("action_type", [
  z.object({
    action_type: z.literal("Http"),
    action: AutomationHttpActionSchema,
  }),
  z.object({
    action_type: z.literal("Freshdesk"),
    action: AutomationFreshdeskActionSchema,
  }),
]);

export const CreateAutomationRequestSchema = z.object({
  name: z.string().min(1, "Name is required").max(255),
  description: z.string().nullable().optional(),
  is_active: z.boolean().optional(),
  trigger_event: AutomationTriggerEventSchema,
  filter_groups: z.array(AutomationFilterGroupSchema).optional(),
  actions: z.array(AutomationActionSchema).min(1),
});

export type CreateAutomationRequest = z.infer<
  typeof CreateAutomationRequestSchema
>;

export const UpdateAutomationRequestSchema = CreateAutomationRequestSchema.omit(
  { trigger_event: true },
).partial();

export type UpdateAutomationRequest = z.infer<
  typeof UpdateAutomationRequestSchema
>;

export interface ListAutomationLogsRequest {
  status?: AutomationLogStatus;
  is_test?: boolean;
  from?: string;
  to?: string;
  page?: number;
  per_page?: number;
}

export interface PaginatedAutomationLogsResponse {
  data: AutomationLog[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

export interface TestAutomationRequest {
  sample_payload?: Record<string, unknown>;
}

export interface TestAutomationResponse {
  status_code: number;
  status_text: string;
  request: {
    method: string;
    url: string;
    headers: Record<string, string>;
    body: unknown;
  };
  response: {
    status_code: number;
    headers: Record<string, string>;
    body: string;
  };
}
