// DO NOT EDIT — auto-generated

import type { E164 } from "../../common/e164.js";
import type { Email } from "../../common/email.js";
import type { EntityDeleted } from "../../common/entity.js";
import type { Hostname } from "../../common/hostname.js";

export type GuestTouchpointType = "WebWidget";

export interface Guest {
  id: string;
  workspace_id: string;
  touchpoint_type: GuestTouchpointType;
  touchpoint_id: string;
  name?: string | null;
  email?: Email | null;
  phone_number?: E164 | null;
  password?: string | null;
  sbc_primary?: Hostname | null;
  sbc_secondary?: Hostname | null;
  expires_at: string;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
}

export type GuestEvent =
  | { event_type: "Upserted"; payload: Guest }
  | { event_type: "Deleted"; payload: EntityDeleted };

export type GuestEventType = "Upserted" | "Deleted";
