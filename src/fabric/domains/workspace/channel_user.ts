// DO NOT EDIT — auto-generated

import type { EntityDeleted } from "../../common/entity.js";

export type ChannelUserRole = "Manager" | "Member" | "Guest";

export interface ChannelUser {
  id: string;
  workspace_id: string;
  channel_id: string;
  user_id: string;
  role: ChannelUserRole;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
}

export type ChannelUserEvent =
  | { event_type: "Upserted"; payload: ChannelUser }
  | { event_type: "Deleted"; payload: EntityDeleted };

export type ChannelUserEventType = "Upserted" | "Deleted";
