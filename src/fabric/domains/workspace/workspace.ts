// DO NOT EDIT — auto-generated

import type { EntityDeleted } from "../../common/entity.js";

export type WorkspaceBillingProvider = "Stripe" | "Zoho";

export interface Workspace {
  id: string;
  name: string;
  avatar_path?: string | null;
  avatar_hash?: string | null;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
}

export type WorkspaceEvent =
  | { event_type: "Upserted"; payload: Workspace }
  | { event_type: "Deleted"; payload: EntityDeleted };

export type WorkspaceEventType = "Upserted" | "Deleted";
