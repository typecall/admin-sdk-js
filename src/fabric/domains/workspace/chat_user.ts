// DO NOT EDIT — auto-generated

import type { EntityDeleted } from "../../common/entity.js";

export type ChatUserRole = "Admin" | "Member" | "Guest";

export interface ChatUser {
  id: string;
  workspace_id: string;
  chat_id: string;
  user_id: string;
  role: ChatUserRole;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
}

export type ChatUserEvent =
  | { event_type: "Upserted"; payload: ChatUser }
  | { event_type: "Deleted"; payload: EntityDeleted };

export type ChatUserEventType = "Upserted" | "Deleted";
