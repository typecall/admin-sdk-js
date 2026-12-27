import { z } from "zod";
import type { CardBrand } from "../../../common/brand.js";
import type {
  Subscription,
  SubscriptionIntervalUnit,
} from "../../../domains/workspace/subscription.js";
import { TrialPlanSchema } from "./workspace.js";

export const CreateSubscriptionRequestSchema = z.object({
  provider_type: z.string().min(1),
  provider_id: z.string().min(1),
  plan: TrialPlanSchema,
  seats: z.number().int().min(1).max(100),
});

export type CreateSubscriptionRequest = z.infer<
  typeof CreateSubscriptionRequestSchema
>;

export const SubscriptionPlanChangeRequestSchema = z.object({
  plan_code: z.string().min(1),
  interval_unit: z.enum(["Month", "Year"]).optional(),
});

export type SubscriptionPlanChangeRequest = z.infer<
  typeof SubscriptionPlanChangeRequestSchema
>;

export type SubscriptionChangeTiming = "immediate" | "next_period";

export interface SubscriptionProrationLine {
  label: string;
  amount: number;
}

export interface SubscriptionChangePreview {
  effective_timing: SubscriptionChangeTiming;
  effective_date: string;
  plan_code: string;
  plan_name: string;
  interval_unit: SubscriptionIntervalUnit;
  seats: number;
  unit_price: number;
  currency: string;
  next_payment_amount: number;
  next_payment_date: string;
  proration_lines: SubscriptionProrationLine[];
  due_today: number;
}

export interface SubscriptionChangeResponse {
  subscription: Subscription;
  effective_timing: SubscriptionChangeTiming;
}

export interface UpcomingInvoiceLineItem {
  label: string;
  quantity?: number;
  unit_price?: number;
  amount: number;
  is_prorated?: boolean;
}

export interface UpcomingInvoicePaymentMethod {
  id: string;
  brand?: CardBrand | null;
  last_four: string;
}

export interface UpcomingInvoice {
  invoice_date: string;
  plan_code: string;
  plan_name: string;
  interval_unit: SubscriptionIntervalUnit;
  period_start: string;
  period_end: string;
  currency: string;
  line_items: UpcomingInvoiceLineItem[];
  total_due: number;
  payment_method?: UpcomingInvoicePaymentMethod | null;
}

export interface SubscriptionSeatPendingAdjustment {
  amount: number;
  period_label: string;
}

export interface SubscriptionSeatSummary {
  assigned_seats: number;
  paid_seats: number;
  available_seats: number;
  invited_count: number;
  has_valid_payment_method: boolean;
  can_purchase_seats_inline: boolean;
  max_seats: number;
  plan_code: string;
  plan_name: string;
  billing_cycle: SubscriptionIntervalUnit;
  unit_price: number;
  currency: string;
  next_invoice_date: string;
  pending_adjustment?: SubscriptionSeatPendingAdjustment | null;
}

export const PreviewSeatChangeRequestSchema = z.object({
  delta_seats: z.number().int().min(1).max(100),
});

export type PreviewSeatChangeRequest = z.infer<
  typeof PreviewSeatChangeRequestSchema
>;

export interface SubscriptionSeatQuotePreview {
  quote_token: string;
  current_paid_seats: number;
  new_paid_seats: number;
  delta_seats: number;
  assigned_seats: number;
  available_seats: number;
  proration_period: string;
  proration_period_start: string;
  proration_period_end: string;
  prorated_amount: number;
  unit_price: number;
  renewal_amount: number;
  next_invoice_date: string;
  total_due: number;
  currency: string;
}

export const AddSubscriptionSeatsRequestSchema = z.object({
  delta_seats: z.number().int().min(1).max(100),
  quote_token: z.string().min(1).optional(),
});

export type AddSubscriptionSeatsRequest = z.infer<
  typeof AddSubscriptionSeatsRequestSchema
>;

export interface AddSubscriptionSeatsResponse {
  subscription: Subscription;
  seats: SubscriptionSeatSummary;
}
