// DO NOT EDIT — auto-generated

import type { EntityDeleted } from "../../common/entity.js";
import type { UserAvailability, UserPreferences, UserRole } from "../../common/user.js";

export interface Account {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  avatar_path?: string | null;
  avatar_hash?: string | null;
  availability: UserAvailability;
  reset_availability_at?: string | null;
  email_verified_at?: string | null;
  max_mobile_devices: number;
  max_desktop_devices: number;
  workspaces: AccountWorkspace[];
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
  suspended_at?: string | null;
  preferences?: UserPreferences | null;
}

export interface AccountWorkspace {
  id: string;
  name: string;
  shard: string;
  avatar_path?: string | null;
  avatar_hash?: string | null;
  user_id: string;
  user_role: UserRole;
  is_active: boolean;
  joined_at: string;
}

export type AccountEvent =
  | { event_type: "Upserted"; payload: Account }
  | { event_type: "Deleted"; payload: EntityDeleted };

export type AccountEventType = "Upserted" | "Deleted";
