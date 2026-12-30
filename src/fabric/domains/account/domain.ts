// DO NOT EDIT — auto-generated

import type { EntityDeleted } from "../../common/entity.js";

export interface Domain {
  id: string;
  workspace_id: string;
  domain: string;
  verification_token: string;
  verified_at?: string | null;
  allow_external_workspaces: boolean;
  allow_workspace_creation: boolean;
  auto_join_verified_domain: boolean;
  created_at: string;
  updated_at: string;
}

export type DomainEvent =
  | { event_type: "Upserted"; payload: Domain }
  | { event_type: "Deleted"; payload: EntityDeleted };

export type DomainEventType = "Upserted" | "Deleted";
