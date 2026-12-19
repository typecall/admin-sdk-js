// DO NOT EDIT — auto-generated

import type { EntityDeleted } from "../../common/entity.js";
import type { Handle } from "../../common/handle.js";

export type ThreadStatus = "Open" | "Pending" | "Resolved" | "Closed";

export interface ThreadKey {
  channel_id: string;
  handle: Handle;
}

export interface Thread {
  id: string;
  workspace_id: string;
  channel_id: string;
  handle: Handle;
  status: ThreadStatus;
  assignees: Handle[];
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
}

export interface ThreadStatusChanged {
  workspace_id: string;
  channel_id: string;
  thread_handle: Handle;
  previous_status: ThreadStatus;
  new_status: ThreadStatus;
}

export interface ThreadAssigneeAdded {
  workspace_id: string;
  channel_id: string;
  thread_handle: Handle;
  assignee: Handle;
}

export interface ThreadAssigneeRemoved {
  workspace_id: string;
  channel_id: string;
  thread_handle: Handle;
  assignee: Handle;
}

export type ThreadEvent =
  | { event_type: "Upserted"; payload: Thread }
  | { event_type: "StatusChanged"; payload: ThreadStatusChanged }
  | { event_type: "AssigneeAdded"; payload: ThreadAssigneeAdded }
  | { event_type: "AssigneeRemoved"; payload: ThreadAssigneeRemoved }
  | { event_type: "Deleted"; payload: EntityDeleted };

export type ThreadEventType =
  | "Upserted"
  | "StatusChanged"
  | "AssigneeAdded"
  | "AssigneeRemoved"
  | "Deleted";
