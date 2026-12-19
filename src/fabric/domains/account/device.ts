// DO NOT EDIT — auto-generated

import type { Country } from "../../common/country.js";
import type { EntityDeleted } from "../../common/entity.js";
import type { Hostname } from "../../common/hostname.js";

export type DevicePlatform = "Android" | "Ios" | "Macos" | "Windows";

export interface Device {
  id: string;
  account_id: string;
  device_name: string;
  device_token: string;
  call_token?: string | null;
  notification_token?: string | null;
  platform: DevicePlatform;
  location: Country;
  password: string;
  sbc_primary: Hostname;
  sbc_secondary: Hostname;
  expires_at: string;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
}

export type DeviceEvent =
  | { event_type: "Upserted"; payload: Device }
  | { event_type: "Deleted"; payload: EntityDeleted };

export type DeviceEventType = "Upserted" | "Deleted";
