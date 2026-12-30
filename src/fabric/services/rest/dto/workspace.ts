import { z } from "zod";
import type { User } from "../../../domains/workspace/user.js";
import type { Workspace } from "../../../domains/workspace/workspace.js";

export interface WorkspaceBillingAddress {
  line_1?: string | null;
  line_2?: string | null;
  city?: string | null;
  state?: string | null;
  zip?: string | null;
  country?: string | null;
}

export const UpdateWorkspaceAddressSchema = z.object({
  line_1: z.string().nullable().optional(),
  line_2: z.string().nullable().optional(),
  address_1: z.string().nullable().optional(),
  address_2: z.string().nullable().optional(),
  city: z.string().nullable().optional(),
  state: z.string().nullable().optional(),
  zip: z.string().nullable().optional(),
  country: z.string().optional(),
});

export type UpdateWorkspaceAddress = z.infer<
  typeof UpdateWorkspaceAddressSchema
>;

export const SubscriptionPlanSchema = z.enum([
  "EssentialMonthly",
  "EssentialYearly",
  "ProMonthly",
  "ProYearly",
  "Enterprise",
]);
export type SubscriptionPlan = z.infer<typeof SubscriptionPlanSchema>;

export const TrialPlanSchema = z.enum([
  "EssentialMonthly",
  "EssentialYearly",
  "ProMonthly",
  "ProYearly",
]);
export type TrialPlan = z.infer<typeof TrialPlanSchema>;

export interface WorkspaceBillingProfile {
  id: string;
  name: string;
  avatar_path?: string | null;
  avatar_hash?: string | null;
  status: string;
  preferred_language?: string | null;
  currency?: string | null;
  contact_name?: string | null;
  contact_surname?: string | null;
  contact_email?: string | null;
  tax_number?: string | null;
  plan?: SubscriptionPlan | (string & {}) | null;
  seats?: number | null;
  is_activated?: boolean;
  auto_approve_join_requests?: boolean;
  address?: WorkspaceBillingAddress | null;
  created_at?: string;
  updated_at?: string;
}

export const UpdateWorkspaceRequestSchema = z.object({
  name: z.string().min(1).max(65).optional(),
  avatar_path: z.string().nullable().optional(),
  avatar_hash: z.string().nullable().optional(),
  auto_approve_join_requests: z.boolean().optional(),
  contact_name: z.string().optional(),
  contact_surname: z.string().optional(),
  contact_email: z.string().email().optional(),
  tax_number: z.string().max(100).nullable().optional(),
  address: UpdateWorkspaceAddressSchema.optional(),
});

export type UpdateWorkspaceRequest = z.infer<
  typeof UpdateWorkspaceRequestSchema
>;

export const TransferWorkspaceOwnershipRequestSchema = z.object({
  user_id: z.string().min(1, "User ID is required"),
});

export type TransferWorkspaceOwnershipRequest = z.infer<
  typeof TransferWorkspaceOwnershipRequestSchema
>;

export const CreateWorkspaceRequestSchema = z.object({
  name: z.string().optional(),
});

export type CreateWorkspaceRequest = z.infer<
  typeof CreateWorkspaceRequestSchema
>;

export type WorkspaceJoinResult =
  | { joined: true; workspace: Workspace; user: User }
  | { joined: false; reason: "no_available_seats" };
