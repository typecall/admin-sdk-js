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

export interface Invoice {
  id: string;
  workspace_id: string;
  number: string;
  issue_date: string;
  due_date: string;
  currency: string;
  total: Money;
  balance: Money;
  status: InvoiceStatus;
  customer_id?: string | null;
  invoice_url?: string | null;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
}

export type InvoiceEvent =
  | { event_type: "Upserted"; payload: Invoice }
  | { event_type: "Deleted"; payload: EntityDeleted };

export type InvoiceEventType = "Upserted" | "Deleted";
