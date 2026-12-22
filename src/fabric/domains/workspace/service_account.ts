// DO NOT EDIT — auto-generated

import type { EntityDeleted } from "../../common/entity.js";

export type ServiceAccountStatus = "Active" | "Revoked";

export type ServiceAccountScopeType = "Wallboard";

export type ServiceAccountWallboardPermission = "WallboardRead" | "AnalyticsRead" | "ChannelsRead";

export interface ServiceAccountWallboardScope {
  wallboard_id: string;
  permissions: ServiceAccountWallboardPermission[];
}

export type ServiceAccountScope = { scope_type: "Wallboard"; scope: ServiceAccountWallboardScope };

export type ServiceAccount = {
  id: string;
  workspace_id: string;
  name: string;
  status: ServiceAccountStatus;
  approved_by_user_id?: string | null;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
} & ServiceAccountScope;

export type ServiceAccountEvent =
  | { event_type: "Upserted"; payload: ServiceAccount }
  | { event_type: "Deleted"; payload: EntityDeleted };

export type ServiceAccountEventType = "Upserted" | "Deleted";
