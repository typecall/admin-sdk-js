import { z } from "zod";
import type { ServiceAccountScopeType } from "../../../domains/workspace/service_account.js";

export const ServiceAccountScopeTypeSchema = z.enum(["Wallboard"]);

export const ApproveServiceAccountCodeRequestSchema = z.object({
  user_code: z.string().min(1, "Pairing code is required"),
  device_name: z.string().max(255).nullable().optional(),
});

export type ApproveServiceAccountCodeRequest = z.infer<
  typeof ApproveServiceAccountCodeRequestSchema
>;

export interface ListServiceAccountsParams {
  scope_type?: ServiceAccountScopeType;
  scope_id?: string;
}
