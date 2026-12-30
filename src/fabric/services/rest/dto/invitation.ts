import { z } from "zod";
import type { User } from "../../../domains/workspace/user.js";
import type { Workspace } from "../../../domains/workspace/workspace.js";

export const CreateInvitationRequestSchema = z.object({
  email: z.email("Invalid email address"),
  role: z.enum(["Member", "Admin"]),
  has_paid_seat: z.boolean(),
  first_name: z.string().max(255).nullable().optional(),
  last_name: z.string().max(255).nullable().optional(),
  extension: z.string().max(32).nullable().optional(),
  quote_token: z.string().nullable().optional(),
});

export type CreateInvitationRequest = z.infer<
  typeof CreateInvitationRequestSchema
>;

export interface AcceptInvitationResponse {
  workspace: Workspace;
  user: User;
}
