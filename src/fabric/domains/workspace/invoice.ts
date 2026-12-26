// DO NOT EDIT — auto-generated

import type { EntityDeleted } from "../../common/entity.js";
import type { Money } from "../../common/money.js";

export type InvoiceStatus =
  | "Draft"
  | "Sent"
  | "Unpaid"
  | "Overdue"
  | "Paid"
  | "Void";

export interface InvoiceLineItem {
  description: string;
  period_start?: string | null;
  period_end?: string | null;
  quantity: number;
  unit_price: Money;
  amount: Money;
}

export interface InvoiceDiscount {
  label: string;
  amount: Money;
}

export interface Invoice {
  id: string;
  workspace_id: string;
  number: string;
  issue_date: string;
  due_date: string;
  paid_at?: string | null;
  currency: string;
  total: Money;
  balance: Money;
  status: InvoiceStatus;
  customer_id?: string | null;
  invoice_url?: string | null;
  line_items: InvoiceLineItem[];
  discounts: InvoiceDiscount[];
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
}

export type InvoiceEvent =
  | { event_type: "Upserted"; payload: Invoice }
  | { event_type: "Deleted"; payload: EntityDeleted };

export type InvoiceEventType = "Upserted" | "Deleted";
