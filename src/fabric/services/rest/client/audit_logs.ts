import type {
  AuditLog,
  ExportAuditLogsRequest,
  ListAuditLogsRequest,
  PaginatedAuditLogsResponse,
} from "../dto/audit_log.js";
import { BaseResourceClient } from "./base.js";

function buildFilterParams(params: ListAuditLogsRequest): URLSearchParams {
  const query = new URLSearchParams();

  if (params.page !== undefined) query.append("page", String(params.page));
  if (params.per_page !== undefined)
    query.append("per_page", String(params.per_page));
  if (params.sort) query.append("sort", params.sort);
  if (params.sort_dir) query.append("sort_dir", params.sort_dir);
  if (params.search) query.append("search", params.search);
  if (params.entity_id) query.append("entity_id", params.entity_id);
  if (params.correlation_id)
    query.append("correlation_id", params.correlation_id);
  if (params.from) query.append("from", params.from);
  if (params.to) query.append("to", params.to);

  if (params.categories) {
    for (const category of params.categories) {
      query.append("categories[]", category);
    }
  }
  if (params.event_types) {
    for (const eventType of params.event_types) {
      query.append("event_types[]", eventType);
    }
  }
  if (params.entity_types) {
    for (const entityType of params.entity_types) {
      query.append("entity_types[]", entityType);
    }
  }
  if (params.actor_ids) {
    for (const actorId of params.actor_ids) {
      query.append("actor_ids[]", actorId);
    }
  }

  return query;
}

export class AuditLogsClient extends BaseResourceClient {
  list(
    params: ListAuditLogsRequest = {},
  ): Promise<PaginatedAuditLogsResponse> {
    const qs = buildFilterParams(params).toString();
    const queryString = qs ? `?${qs}` : "";

    return this.transport.request<PaginatedAuditLogsResponse>(
      `/audit-logs${queryString}`,
    );
  }

  get(id: string): Promise<AuditLog> {
    return this.transport.requestData<AuditLog>(`/audit-logs/${id}`);
  }

  exportCsv(params: ExportAuditLogsRequest = {}): Promise<Blob> {
    const query = buildFilterParams(params);
    if (params.timezone) {
      query.append("timezone", params.timezone);
    }
    const qs = query.toString();
    const queryString = qs ? `?${qs}` : "";

    return this.transport.requestBlob(`/audit-logs/export${queryString}`, {
      headers: {
        Accept: "text/csv",
      },
    });
  }
}
