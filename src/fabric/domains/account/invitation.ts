// DO NOT EDIT — auto-generated

import type { EntityDeleted } from "../../common/entity.js";
import type { UserRole } from "../../common/user.js";

export interface Invitation {
  id: string;
  workspace_id: string;
  workspace_name: string;
  email: string;
  first_name?: string | null;
  last_name?: string | null;
  role: UserRole;
  has_paid_seat: boolean;
  extension?: string | null;
  invited_by_account_id: string;
  expires_at: string;
  resent_at?: string | null;
  accepted_at?: string | null;
  created_at: string;
  updated_at: string;
}

export type InvitationEvent =
  | { event_type: "Upserted"; payload: Invitation }
  | { event_type: "Deleted"; payload: EntityDeleted };

export type InvitationEventType = "Upserted" | "Deleted";
