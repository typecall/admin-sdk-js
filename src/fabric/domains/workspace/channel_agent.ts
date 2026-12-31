// DO NOT EDIT — auto-generated

import type { EntityDeleted } from "../../common/entity.js";

export interface SettingsVoice {
  allow_handoff: boolean;
}

export interface SettingsMessages {
  is_enabled: boolean;
  business_hours_id?: string | null;
  handoff_on_customer_request: boolean;
  handoff_on_low_confidence: boolean;
}

export interface ChannelAgent {
  id: string;
  workspace_id: string;
  channel_id: string;
  agent_id: string;
  is_active: boolean;
  instructions?: string | null;
  instructions_voice?: string | null;
  instructions_messages?: string | null;
  settings_voice: SettingsVoice;
  settings_messages: SettingsMessages;
  sample_questions: string[];
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
}

export type ChannelAgentEvent =
  | { event_type: "Upserted"; payload: ChannelAgent }
  | { event_type: "Deleted"; payload: EntityDeleted };

export type ChannelAgentEventType = "Upserted" | "Deleted";
