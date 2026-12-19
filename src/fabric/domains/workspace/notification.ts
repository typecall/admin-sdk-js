// DO NOT EDIT — auto-generated

import type { EntityDeleted } from "../../common/entity.js";
import type { Handle } from "../../common/handle.js";

export type Notification = {
  id: string;
  workspace_id: string;
  user_id: string;
  group_id?: string | null;
  created_at: string;
} & NotificationPayload;

export type NotificationPayload = { payload_type: "CommunicationMessageReceived"; payload: CommunicationMessageReceived };

export interface CommunicationMessageReceived {
  conversation_id: string;
  communication_id: string;
  sender_handle: Handle;
  thread_handle?: Handle | null;
  preview: string;
  received_at: string;
}

export type NotificationPayloadType = "CommunicationMessageReceived";

export interface NotificationReadMarker {
  workspace_id: string;
  user_id: string;
  notification_ids: string[];
  read_at?: string | null;
}

export interface NotificationReadAllMarker {
  workspace_id: string;
  user_id: string;
  group_id?: string | null;
  read_before: string;
  read_at: string;
}

export interface NotificationArchiveMarker {
  workspace_id: string;
  user_id: string;
  notification_ids: string[];
  archived_at?: string | null;
}

export interface NotificationArchiveAllMarker {
  workspace_id: string;
  user_id: string;
  group_id?: string | null;
  archived_before: string;
  archived_at: string;
}

export type NotificationEvent =
  | { event_type: "Upserted"; payload: Notification }
  | { event_type: "Deleted"; payload: EntityDeleted }
  | { event_type: "Read"; payload: NotificationReadMarker }
  | { event_type: "Unread"; payload: NotificationReadMarker }
  | { event_type: "ReadAll"; payload: NotificationReadAllMarker }
  | { event_type: "Archived"; payload: NotificationArchiveMarker }
  | { event_type: "Unarchived"; payload: NotificationArchiveMarker }
  | { event_type: "ArchiveAll"; payload: NotificationArchiveAllMarker };

export type NotificationEventType =
  | "Upserted"
  | "Deleted"
  | "Read"
  | "Unread"
  | "ReadAll"
  | "Archived"
  | "Unarchived"
  | "ArchiveAll";
