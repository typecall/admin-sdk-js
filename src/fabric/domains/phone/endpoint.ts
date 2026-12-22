// DO NOT EDIT — auto-generated

import type { EntityDeleted } from "../../common/entity.js";
import type { DevicePlatform } from "../account/device.js";

export interface DeviceEndpoint {
  account_id: string;
  platform: DevicePlatform;
  token: string;
  call_token?: string | null;
  notification_token?: string | null;
}

export interface PhoneEndpoint {
  workspace_id: string;
  user_id?: string | null;
  mac_address?: string | null;
}

export interface AgentEndpoint {
  workspace_id: string;
  agent_id: string;
}

export interface GuestEndpoint {
  workspace_id: string;
  guest_id: string;
  name?: string | null;
}

export type EndpointDisposition = "Offline" | "Idle" | "Ringing" | "Busy";

export type EndpointCategoryType = "Device" | "Phone" | "Agent" | "Guest";

export type EndpointCategory =
  | { category_type: "Device"; category: DeviceEndpoint }
  | { category_type: "Phone"; category: PhoneEndpoint }
  | { category_type: "Agent"; category: AgentEndpoint }
  | { category_type: "Guest"; category: GuestEndpoint };

export type Endpoint = {
  id: string;
  name: string;
  disposition: EndpointDisposition;
} & EndpointCategory;

export type EndpointEvent =
  | { event_type: "Upserted"; payload: Endpoint }
  | { event_type: "Deleted"; payload: EntityDeleted };

export type EndpointEventType = "Upserted" | "Deleted";
