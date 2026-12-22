// DO NOT EDIT — auto-generated

import type { EntityDeleted } from "../../common/entity.js";

export interface WallboardChannel {
  id: string;
  workspace_id: string;
  wallboard_id: string;
  channel_id: string;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
}

export type WallboardChannelEvent =
  | { event_type: "Upserted"; payload: WallboardChannel }
  | { event_type: "Deleted"; payload: EntityDeleted };

export type WallboardChannelEventType = "Upserted" | "Deleted";
