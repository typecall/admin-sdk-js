// DO NOT EDIT — auto-generated

import type { EntityDeleted } from "../../common/entity.js";

export type WebWidgetStatus = "Draft" | "Live" | "Paused";

export type WebWidgetPosition = "BottomLeft" | "BottomRight";

export type WebWidgetAvailabilityType = "AlwaysAvailable" | "UseBusinessHours";

export type WebWidgetOfflineBehaviorType = "HideWidget" | "ShowOfflineNotice" | "CollectMessage";

export interface WebWidgetOfflineBehaviorHideWidget {}

export interface WebWidgetOfflineBehaviorShowOfflineNotice {
  message?: string | null;
}

export interface WebWidgetOfflineBehaviorCollectMessage {
  message?: string | null;
  channel_id?: string | null;
}

export type WebWidgetOfflineBehavior =
  | { offline_behavior_type: "HideWidget"; offline_behavior: WebWidgetOfflineBehaviorHideWidget }
  | { offline_behavior_type: "ShowOfflineNotice"; offline_behavior: WebWidgetOfflineBehaviorShowOfflineNotice }
  | { offline_behavior_type: "CollectMessage"; offline_behavior: WebWidgetOfflineBehaviorCollectMessage };

export interface WebWidgetAvailabilityAlwaysAvailable {}

export type WebWidgetAvailabilityUseBusinessHours = {
  business_hours_id: string;
} & WebWidgetOfflineBehavior;

export type WebWidgetAvailability =
  | { availability_type: "AlwaysAvailable"; availability: WebWidgetAvailabilityAlwaysAvailable }
  | { availability_type: "UseBusinessHours"; availability: WebWidgetAvailabilityUseBusinessHours };

export interface WebWidgetChatFeature {
  enabled: boolean;
  channel_id?: string | null;
  welcome_message?: string | null;
}

export interface WebWidgetCallingFeature {
  enabled: boolean;
  phone_number_id?: string | null;
}

export interface WebWidgetFeatures {
  chat: WebWidgetChatFeature;
  calling: WebWidgetCallingFeature;
}

export interface WebWidgetAppearance {
  accent_color: string;
  company_name: string;
  header_title?: string | null;
  header_subtitle?: string | null;
  launcher_label: string;
  position: WebWidgetPosition;
}

export type WebWidget = {
  id: string;
  workspace_id: string;
  name: string;
  status: WebWidgetStatus;
  allowed_origins: string[];
  features: WebWidgetFeatures;
  appearance: WebWidgetAppearance;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
} & WebWidgetAvailability;

export type WebWidgetEvent =
  | { event_type: "Upserted"; payload: WebWidget }
  | { event_type: "Deleted"; payload: EntityDeleted };

export type WebWidgetEventType = "Upserted" | "Deleted";
