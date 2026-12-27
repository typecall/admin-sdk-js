// DO NOT EDIT — auto-generated

import type { EntityDeleted } from "../../common/entity.js";
import type { Gender } from "../../common/gender.js";
import type { Handle } from "../../common/handle.js";
import type { Hostname } from "../../common/hostname.js";
import type { LanguageCode } from "../../common/language.js";

export type AgentRole = "Analyst" | "Operator" | "Supervisor";

export type AgentResponseStyle = "Direct" | "Warm" | "Formal";

export interface AgentTool {}

export interface Agent {
  id: string;
  workspace_id: string;
  name: string;
  description?: string | null;
  role: AgentRole;
  is_active: boolean;
  avatar_path?: string | null;
  avatar_hash?: string | null;
  icon?: string | null;
  language_codes: LanguageCode[];
  gender?: Gender | null;
  response_style: AgentResponseStyle;
  instructions: string;
  tools: AgentTool[];
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
}

export type AgentEvent =
  | { event_type: "Upserted"; payload: Agent }
  | { event_type: "Deleted"; payload: EntityDeleted }
  | { event_type: "ReplyOpportunityDetected"; payload: AgentReplyOpportunity };

export type AgentEventType = "Upserted" | "Deleted" | "ReplyOpportunityDetected";

export interface AgentWorker {
  id: string;
  workspace_id: string;
  agent_id: string;
  host: Hostname;
  password: string;
  sbc_primary: Hostname;
  sbc_secondary: Hostname;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
}

export interface AgentReplyOpportunity {
  workspace_id: string;
  agent_id: string;
  agent_worker_id: string;
  conversation_id: string;
  thread_handle?: Handle | null;
  communication_id: string;
}
