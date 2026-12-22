// DO NOT EDIT — auto-generated

import type { EntityDeleted } from "../../common/entity.js";

export interface KnowledgeSourceChannel {
  id: string;
  workspace_id: string;
  knowledge_source_id: string;
  channel_id: string;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
}

export type KnowledgeSourceChannelEvent =
  | { event_type: "Upserted"; payload: KnowledgeSourceChannel }
  | { event_type: "Deleted"; payload: EntityDeleted };

export type KnowledgeSourceChannelEventType = "Upserted" | "Deleted";
