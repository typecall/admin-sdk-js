import { z } from "zod";
import type { Invoice } from "../../../domains/workspace/invoice.js";

export interface InvoicePaymentUrlResponse {
  payment_url?: string;
  data?: string | null;
}

export const PayInvoiceRequestSchema = z.object({
  payment_method_id: z.string().min(1).nullable().optional(),
});

export type PayInvoiceRequest = z.infer<typeof PayInvoiceRequestSchema>;

export interface PayInvoiceResponse {
  status: "paid" | "failed" | "requires_action";
  invoice: Invoice;
}
