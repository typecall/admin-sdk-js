import { z } from "zod";
import type { CardBrand } from "../../../common/brand.js";

export const CreatePaymentMethodRequestSchema = z.object({
  provider_type: z.string().min(1),
  provider_id: z.string().min(1),
});

export type CreatePaymentMethodRequest = z.infer<
  typeof CreatePaymentMethodRequestSchema
>;

export const ReplacePaymentMethodRequestSchema =
  CreatePaymentMethodRequestSchema;

export type ReplacePaymentMethodRequest = CreatePaymentMethodRequest;

export interface CreatePaymentMethodUrlResponse {
  url: string;
}

export type PaymentMethodSetupIntentStatus =
  | "requires_payment_method"
  | "requires_action"
  | "processing"
  | "succeeded"
  | "failed"
  | "canceled";

export interface PaymentMethodSetupIntentCard {
  brand?: CardBrand | null;
  last_four: string;
  expiry_month: number;
  expiry_year: number;
}

export interface PaymentMethodSetupIntent {
  id: string;
  client_secret?: string | null;
  status: PaymentMethodSetupIntentStatus;
  payment_method_id?: string | null;
  card?: PaymentMethodSetupIntentCard | null;
  error_code?: string | null;
  error_message?: string | null;
}
