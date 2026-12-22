// DO NOT EDIT — auto-generated

import type { EntityDeleted } from "../../common/entity.js";

export type WebWidgetStatus = "Draft" | "Live" | "Paused";

export type WebWidgetPosition = "BottomLeft" | "BottomRight";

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

export interface WebWidget {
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
}

export type WebWidgetEvent =
  | { event_type: "Upserted"; payload: WebWidget }
  | { event_type: "Deleted"; payload: EntityDeleted };

export type WebWidgetEventType = "Upserted" | "Deleted";
