import type { EntityType } from "../../../common/entity.js";

export type AuditLogCategory =
  | "Channels"
  | "Phones"
  | "Members"
  | "Agents"
  | "PhoneNumbers"
  | "BusinessHours"
  | "KnowledgeBase"
  | "Wallboards"
  | "WebWidgets"
  | "Tags"
  | "Integrations"
  | "Billing"
  | "Settings";

export type AuditEventType =
  | "EntityCreated"
  | "EntityUpdated"
  | "EntityDeleted"
  | "EntityRestored";

export interface AuditFieldChange {
  field: string;
  before: unknown;
  after: unknown;
  redacted: boolean;
}

export interface EntityChangeEvent {
  changes: AuditFieldChange[];
}

export type AuditEvent =
  | { event_type: "EntityCreated"; event: EntityChangeEvent }
  | { event_type: "EntityUpdated"; event: EntityChangeEvent }
  | { event_type: "EntityDeleted"; event: EntityChangeEvent }
  | { event_type: "EntityRestored"; event: EntityChangeEvent };

export type AuditLog = {
  id: string;
  workspace_id: string;
  category: AuditLogCategory;
  actor_type: EntityType;
  actor_id: string;
  actor_label: string | null;
  entity_type: EntityType | null;
  entity_id: string | null;
  entity_label: string | null;
  correlation_id: string | null;
  token_id: string | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
} & AuditEvent;

export type AuditLogSortField =
  | "created_at"
  | "event_type"
  | "actor_label"
  | "ip_address";

export type AuditLogSortDir = "asc" | "desc";

export interface ListAuditLogsRequest {
  page?: number;
  per_page?: number;
  sort?: AuditLogSortField;
  sort_dir?: AuditLogSortDir;
  search?: string;
  categories?: AuditLogCategory[];
  event_types?: AuditEventType[];
  entity_types?: EntityType[];
  actor_ids?: string[];
  entity_id?: string;
  correlation_id?: string;
  from?: string;
  to?: string;
}

export interface ExportAuditLogsRequest
  extends Omit<ListAuditLogsRequest, "page" | "per_page"> {
  timezone?: string;
}

export interface PaginatedAuditLogsResponse {
  data: AuditLog[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}
