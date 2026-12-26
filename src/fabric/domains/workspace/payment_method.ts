// DO NOT EDIT — auto-generated

import type { CardBrand } from "../../common/brand.js";
import type { EntityDeleted } from "../../common/entity.js";

export type PaymentMethodInstrumentType = "Card";

export interface PaymentMethodInstrumentCard {
  brand?: CardBrand | null;
  last_four: string;
  expiry_month: number;
  expiry_year: number;
}

export type PaymentMethodInstrument = { instrument_type: "Card"; instrument: PaymentMethodInstrumentCard };

export type PaymentMethod = {
  id: string;
  workspace_id: string;
  is_primary: boolean;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
} & PaymentMethodInstrument;

export type PaymentMethodEvent =
  | { event_type: "Upserted"; payload: PaymentMethod }
  | { event_type: "Deleted"; payload: EntityDeleted };

export type PaymentMethodEventType = "Upserted" | "Deleted";
