// DO NOT EDIT — auto-generated

import type { Country } from "../../common/country.js";
import type { E164 } from "../../common/e164.js";
import type { EntityDeleted } from "../../common/entity.js";

export type ChannelNumberCapability =
  | "Voice"
  | "Sms"
  | "Mms"
  | "WhatsAppMessaging"
  | "WhatsAppVoice";

export interface ChannelNumber {
  id: string;
  workspace_id: string;
  phone_number_id: string;
  channel_id: string;
  cid: E164;
  name: string;
  country: Country;
  label?: string | null;
  user_id?: string | null;
  priority: number;
  is_exclusive: boolean;
  capabilities: ChannelNumberCapability[];
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
}

export type ChannelNumberEvent =
  | { event_type: "Upserted"; payload: ChannelNumber }
  | { event_type: "Deleted"; payload: EntityDeleted };

export type ChannelNumberEventType = "Upserted" | "Deleted";
