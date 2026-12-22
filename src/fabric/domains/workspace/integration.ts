// DO NOT EDIT — auto-generated

import type { EntityDeleted } from "../../common/entity.js";
import type { IntegrationChannel } from "./integration_channel.js";

export type IntegrationPlatform = "WhatsApp" | "Notion";

export type IntegrationSettingsType = "WhatsApp" | "Notion";

export interface WhatsAppSettings {
  waba_id: string;
  access_token: string;
  verify_token: string;
}

export interface NotionSettings {
  workspace_id: string;
  workspace_name?: string | null;
  access_token: string;
  refresh_token?: string | null;
  bot_id: string;
}

export type IntegrationSettings =
  | { settings_type: "WhatsApp"; settings: WhatsAppSettings }
  | { settings_type: "Notion"; settings: NotionSettings };

export type Integration = {
  id: string;
  workspace_id: string;
  platform: IntegrationPlatform;
  first_contact_at?: string | null;
  is_active: boolean;
  user_id?: string | null;
  channels: IntegrationChannel[];
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
} & IntegrationSettings;

export type IntegrationEvent =
  | { event_type: "Upserted"; payload: Integration }
  | { event_type: "Deleted"; payload: EntityDeleted };

export type IntegrationEventType = "Upserted" | "Deleted";
