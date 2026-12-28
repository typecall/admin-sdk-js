import type { CallEvent, CallLog } from "../../../domains/analytics/call.js";
import type { Utterance } from "../../../domains/analytics/utterance.js";
import type {
  AnalyticsDirectoryChannel,
  AnalyticsDirectoryUser,
  CallCharge,
  CallsActivityResponse,
  CallsSummaryResponse,
  ChannelPerformanceResponse,
  ChargesSummaryResponse,
  ExportCallLogsRequest,
  GetAnalyticsDirectoryRequest,
  GetCallLogsRequest,
  GetCallsActivityRequest,
  GetCallsSummaryRequest,
  GetChannelPerformanceRequest,
  GetChargesSummaryRequest,
  GetMemberPerformanceRequest,
  MemberPerformanceResponse,
} from "../dto/analytics.js";
import { isNotFoundError } from "../errors.js";
import { BaseResourceClient } from "./base.js";

export interface PaginatedCallLogsResponse {
  data: CallLog[];
  links?: {
    first?: string | null;
    last?: string | null;
    prev?: string | null;
    next?: string | null;
  };
  meta?: {
    current_page: number;
    from?: number | null;
    last_page: number;
    per_page: number;
    to?: number | null;
    total: number;
  };
}

function appendArray(
  query: URLSearchParams,
  key: string,
  values?: readonly string[],
): void {
  if (!values) return;
  for (const value of values) {
    query.append(`${key}[]`, value);
  }
}

function buildCallLogsParams(params: GetCallLogsRequest): URLSearchParams {
  const query = new URLSearchParams();
  if (params.from) query.append("from", params.from);
  if (params.to) query.append("to", params.to);
  if (params.timezone) query.append("timezone", params.timezone);
  if (params.page !== undefined) query.append("page", String(params.page));
  if (params.per_page !== undefined)
    query.append("per_page", String(params.per_page));
  if (params.q) query.append("q", params.q);
  if (params.sort_by) query.append("sort_by", params.sort_by);
  if (params.sort_dir) query.append("sort_dir", params.sort_dir);
  if (params.has_recording !== undefined) {
    query.append("has_recording", params.has_recording ? "1" : "0");
  }

  appendArray(query, "outcome", params.outcome);
  appendArray(query, "status", params.status);
  appendArray(query, "category", params.category);
  appendArray(query, "channel_ids", params.channel_ids);
  appendArray(query, "src_handle", params.src_handle);
  appendArray(query, "dst_handle", params.dst_handle);
  appendArray(query, "tag_ids", params.tag_ids);
  appendArray(query, "user_id", params.user_id);

  return query;
}

export class AnalyticsClient extends BaseResourceClient {
  listCallLogs(
    params: GetCallLogsRequest = {},
  ): Promise<PaginatedCallLogsResponse> {
    const qs = buildCallLogsParams(params).toString();
    const queryString = qs ? `?${qs}` : "";

    return this.transport
      .request<PaginatedCallLogsResponse>(`/analytics/calls${queryString}`)
      .catch((err) => {
        if (isNotFoundError(err)) {
          return this.transport.request<PaginatedCallLogsResponse>(
            `/analytics/call-logs${queryString}`,
          );
        }
        throw err;
      });
  }

  exportCallLogsCsv(params: ExportCallLogsRequest = {}): Promise<Blob> {
    const qs = buildCallLogsParams(params).toString();
    const queryString = qs ? `?${qs}` : "";

    return this.transport.requestBlob(`/analytics/calls/export${queryString}`, {
      headers: {
        Accept: "text/csv",
      },
    });
  }

  getCallLog(callLogId: string): Promise<CallLog> {
    return this.transport.requestData<CallLog>(`/analytics/calls/${callLogId}`);
  }

  async listCallEvents(callLogId: string): Promise<CallEvent[]> {
    return this.transport
      .requestData<CallEvent[]>(`/analytics/calls/${callLogId}/events`)
      .catch((err) => {
        if (isNotFoundError(err)) {
          return this.transport.requestData<CallEvent[]>(
            `/analytics/call-logs/${callLogId}/events`,
          );
        }
        throw err;
      });
  }

  listCallUtterances(callLogId: string): Promise<Utterance[]> {
    return this.transport
      .requestData<Utterance[]>(`/analytics/calls/${callLogId}/utterances`)
      .catch((err) => {
        if (isNotFoundError(err)) {
          return this.transport.requestData<Utterance[]>(
            `/analytics/call-logs/${callLogId}/utterances`,
          );
        }
        throw err;
      });
  }

  listCallCharges(callLogId: string): Promise<CallCharge[]> {
    return this.transport.requestData<CallCharge[]>(
      `/analytics/calls/${callLogId}/charges`,
    );
  }

  getCallsSummary(
    params: GetCallsSummaryRequest,
  ): Promise<CallsSummaryResponse> {
    const query = new URLSearchParams();
    query.append("from", params.from);
    query.append("to", params.to);
    if (params.timezone) query.append("timezone", params.timezone);
    if (params.granularity) query.append("granularity", params.granularity);
    if (params.compare !== undefined) {
      query.append("compare", params.compare ? "1" : "0");
    }
    if (params.include_series !== undefined) {
      query.append("include_series", params.include_series ? "1" : "0");
    }
    appendArray(query, "channel_ids", params.channel_ids);
    appendArray(query, "category", params.category);
    appendArray(query, "outcome", params.outcome);
    appendArray(query, "tag_ids", params.tag_ids);

    return this.transport.requestData<CallsSummaryResponse>(
      `/analytics/calls/summary?${query.toString()}`,
    );
  }

  getCallsActivity(
    params: GetCallsActivityRequest,
  ): Promise<CallsActivityResponse> {
    const query = new URLSearchParams();
    query.append("from", params.from);
    query.append("to", params.to);
    if (params.timezone) query.append("timezone", params.timezone);
    if (params.missed_only !== undefined) {
      query.append("missed_only", params.missed_only ? "1" : "0");
    }
    appendArray(query, "channel_ids", params.channel_ids);
    appendArray(query, "category", params.category);
    appendArray(query, "outcome", params.outcome);

    return this.transport.requestData<CallsActivityResponse>(
      `/analytics/calls/activity?${query.toString()}`,
    );
  }

  getChannelPerformance(
    params: GetChannelPerformanceRequest,
  ): Promise<ChannelPerformanceResponse> {
    const query = new URLSearchParams();
    query.append("from", params.from);
    query.append("to", params.to);
    if (params.timezone) query.append("timezone", params.timezone);
    if (params.sort_by) query.append("sort_by", params.sort_by);
    if (params.sort_dir) query.append("sort_dir", params.sort_dir);
    appendArray(query, "channel_ids", params.channel_ids);
    appendArray(query, "category", params.category);

    return this.transport.requestData<ChannelPerformanceResponse>(
      `/analytics/channels/performance?${query.toString()}`,
    );
  }

  getMemberPerformance(
    params: GetMemberPerformanceRequest,
  ): Promise<MemberPerformanceResponse> {
    const query = new URLSearchParams();
    query.append("from", params.from);
    query.append("to", params.to);
    if (params.timezone) query.append("timezone", params.timezone);
    if (params.sort_by) query.append("sort_by", params.sort_by);
    if (params.sort_dir) query.append("sort_dir", params.sort_dir);
    if (params.limit !== undefined) query.append("limit", String(params.limit));
    appendArray(query, "channel_ids", params.channel_ids);
    appendArray(query, "category", params.category);
    appendArray(query, "outcome", params.outcome);
    appendArray(query, "tag_ids", params.tag_ids);

    return this.transport.requestData<MemberPerformanceResponse>(
      `/analytics/members/performance?${query.toString()}`,
    );
  }

  listUsers(
    params: GetAnalyticsDirectoryRequest = {},
  ): Promise<AnalyticsDirectoryUser[]> {
    const query = new URLSearchParams();
    appendArray(query, "channel_ids", params.channel_ids);
    const qs = query.toString();

    return this.transport.requestData<AnalyticsDirectoryUser[]>(
      `/analytics/users${qs ? `?${qs}` : ""}`,
    );
  }

  listChannels(
    params: GetAnalyticsDirectoryRequest = {},
  ): Promise<AnalyticsDirectoryChannel[]> {
    const query = new URLSearchParams();
    appendArray(query, "channel_ids", params.channel_ids);
    const qs = query.toString();

    return this.transport.requestData<AnalyticsDirectoryChannel[]>(
      `/analytics/channels${qs ? `?${qs}` : ""}`,
    );
  }

  getChargesSummary(
    params: GetChargesSummaryRequest,
  ): Promise<ChargesSummaryResponse> {
    const query = new URLSearchParams();
    query.append("from", params.from);
    query.append("to", params.to);
    if (params.timezone) query.append("timezone", params.timezone);
    if (params.granularity) query.append("granularity", params.granularity);
    if (params.compare !== undefined) {
      query.append("compare", params.compare ? "1" : "0");
    }
    if (params.include_series !== undefined) {
      query.append("include_series", params.include_series ? "1" : "0");
    }
    appendArray(query, "channel_ids", params.channel_ids);
    appendArray(query, "category", params.category);

    return this.transport.requestData<ChargesSummaryResponse>(
      `/analytics/charges/summary?${query.toString()}`,
    );
  }
}
