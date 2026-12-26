import { z } from "zod";
import type { CardBrand } from "../../../common/brand.js";
import type {
  Subscription,
  SubscriptionIntervalUnit,
} from "../../../domains/workspace/subscription.js";

export interface PlanIntervalPricing {
  code: string;
  unit_price: number;
}

export interface PlanCatalogEntry {
  code: string;
  name: string;
  tier: "essential" | "pro" | (string & {});
  currency: string;
  trial_days: number;
  reminder_days_before_end: number;
  intervals: {
    monthly: PlanIntervalPricing;
    yearly: PlanIntervalPricing;
  };
}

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
