// DO NOT EDIT — auto-generated

import type { CardBrand } from "../../common/brand.js";
import type { EntityDeleted } from "../../common/entity.js";
import type { Money } from "../../common/money.js";

export type PaymentStatus = "Succeeded" | "Failed" | "Pending" | "Refunded";

export type PaymentInstrumentType =
  | "Card"
  | "BankTransfer"
  | "DirectDebit"
  | "Cash"
  | "Check"
  | "Other";

export interface PaymentInstrumentCard {
  brand?: CardBrand | null;
  last_four?: string | null;
}

export interface PaymentInstrumentBankTransfer {
  bank_name?: string | null;
  reference?: string | null;
}

export interface PaymentInstrumentDirectDebit {
  reference?: string | null;
}

export interface PaymentInstrumentCash {
  reference?: string | null;
}

export interface PaymentInstrumentCheck {
  reference?: string | null;
}

export interface PaymentInstrumentOther {
  label?: string | null;
  reference?: string | null;
}

export type PaymentInstrument =
  | { instrument_type: "Card"; instrument: PaymentInstrumentCard }
  | { instrument_type: "BankTransfer"; instrument: PaymentInstrumentBankTransfer }
  | { instrument_type: "DirectDebit"; instrument: PaymentInstrumentDirectDebit }
  | { instrument_type: "Cash"; instrument: PaymentInstrumentCash }
  | { instrument_type: "Check"; instrument: PaymentInstrumentCheck }
  | { instrument_type: "Other"; instrument: PaymentInstrumentOther };

export type Payment = {
  id: string;
  workspace_id: string;
  invoice_id?: string | null;
  amount: Money;
  status: PaymentStatus;
  attempted_at: string;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
} & PaymentInstrument;

export type PaymentEvent =
  | { event_type: "Upserted"; payload: Payment }
  | { event_type: "Deleted"; payload: EntityDeleted };

export type PaymentEventType = "Upserted" | "Deleted";
