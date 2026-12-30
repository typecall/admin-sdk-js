import { z } from "zod";
import type { Domain } from "../../../domains/account/domain.js";

export const CreateDomainRequestSchema = z.object({
  domain: z.string().min(1),
  allow_external_workspaces: z.boolean(),
  allow_workspace_creation: z.boolean(),
  auto_join_verified_domain: z.boolean(),
});

export type CreateDomainRequest = z.infer<typeof CreateDomainRequestSchema>;

export const UpdateDomainRequestSchema = z.object({
  allow_external_workspaces: z.boolean().optional(),
  allow_workspace_creation: z.boolean().optional(),
  auto_join_verified_domain: z.boolean().optional(),
});

export type UpdateDomainRequest = z.infer<typeof UpdateDomainRequestSchema>;

export function expectedDomainTxtRecord(
  domain: Pick<Domain, "verification_token">,
): string {
  return `typecall-verification=${domain.verification_token}`;
}
