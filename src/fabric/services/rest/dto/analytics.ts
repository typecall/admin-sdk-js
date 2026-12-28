import type { CallCategory, CallOutcome } from "../../../common/call.js";
import type { ChargeCategory } from "../../../domains/analytics/charge.js";

export type AnalyticsSortDir = "asc" | "desc";

export type AnalyticsGranularity =
  "Hour" | "Day" | "Week" | "Month" | "Quarter" | "Year";

export type CallLogsSortField =
  | "originated_at"
  | "category"
  | "src_handle"
  | "dst_handle"
  | "outcome"
  | "talk_time_ms";

export interface GetCallLogsRequest {
  from?: string;
  to?: string;
  timezone?: string;
  outcome?: (CallOutcome | string)[];
  /** @deprecated Prefer `outcome`. */
  status?: string[];
  category?: (CallCategory | string)[];
  channel_ids?: string[];
  src_handle?: string[];
  dst_handle?: string[];
  tag_ids?: string[];
  has_recording?: boolean;
  q?: string;
  sort_by?: CallLogsSortField;
  sort_dir?: AnalyticsSortDir;
  /** @deprecated Ignored by backend until member attribution is indexed. */
  user_id?: string[];
  page?: number;
  per_page?: number;
}

export type ExportCallLogsRequest = Omit<
  GetCallLogsRequest,
  "page" | "per_page"
>;

export interface CallCharge {
  id: string;
  workspace_id: string;
  communication_id: string;
  incurred_at: string;
  category: ChargeCategory;
  amount: string;
  currency_code: string;
  description?: string | null;
}

export interface AnalyticsPeriod {
  from: string;
  to: string;
  timezone: string;
}

export interface AnalyticsSeriesPeriod extends AnalyticsPeriod {
  granularity: AnalyticsGranularity;
}

export interface AnalyticsDateWindow {
  from: string;
  to: string;
}

export interface GetCallsSummaryRequest {
  from: string;
  to: string;
  timezone?: string;
  channel_ids?: string[];
  category?: (CallCategory | string)[];
  outcome?: (CallOutcome | string)[];
  tag_ids?: string[];
  granularity?: AnalyticsGranularity;
  compare?: boolean;
  include_series?: boolean;
}

export interface CallsSummaryTotals {
  total_calls: number;
  incoming_calls: number;
  outgoing_calls: number;
  team_calls: number;
  answered_calls: number;
  unanswered_calls: number;
  incoming_answered_calls: number;
  missed_calls: number;
  answer_rate: number | null;
  incoming_answer_rate: number | null;
  unique_callers: number;
  total_talk_time_ms: number;
  avg_talk_time_ms: number | null;
  avg_answer_time_ms: number | null;
  max_answer_time_ms: number | null;
}

export interface CallsSummaryOutcomeBucket {
  outcome: CallOutcome | string;
  count: number;
  share: number;
}

export interface CallsSummarySeriesBucket {
  start: string;
  end: string;
  total_calls: number;
  incoming_calls: number;
  outgoing_calls: number;
  team_calls: number;
  answered_calls: number;
  unanswered_calls: number;
  missed_calls: number;
  unique_callers: number;
  total_talk_time_ms: number;
  avg_answer_time_ms: number | null;
  max_answer_time_ms: number | null;
}

export interface CallsSummaryResponse {
  period: AnalyticsSeriesPeriod;
  previous_period: AnalyticsDateWindow | null;
  totals: CallsSummaryTotals;
  previous_totals: CallsSummaryTotals | null;
  by_outcome: CallsSummaryOutcomeBucket[];
  series: CallsSummarySeriesBucket[];
}

export interface GetCallsActivityRequest {
  from: string;
  to: string;
  timezone?: string;
  channel_ids?: string[];
  category?: (CallCategory | string)[];
  outcome?: (CallOutcome | string)[];
  missed_only?: boolean;
}

export interface CallsActivityBucket {
  /** 0 = Monday .. 6 = Sunday */
  day_of_week: number;
  /** 0..23 in requested timezone */
  hour: number;
  count: number;
}

export interface CallsActivityResponse {
  period: AnalyticsPeriod;
  total_calls: number;
  max_count: number;
  buckets: CallsActivityBucket[];
}

export type ChannelPerformanceSortField =
  | "incoming_calls"
  | "total_calls"
  | "answered_calls"
  | "unanswered_calls"
  | "missed_calls"
  | "answer_rate"
  | "incoming_answer_rate"
  | "avg_answer_time_ms"
  | "max_answer_time_ms"
  | "avg_talk_time_ms";

export interface GetChannelPerformanceRequest {
  from: string;
  to: string;
  timezone?: string;
  channel_ids?: string[];
  category?: (CallCategory | string)[];
  sort_by?: ChannelPerformanceSortField;
  sort_dir?: AnalyticsSortDir;
}

export interface ChannelPerformanceRow {
  channel_id: string;
  total_calls: number;
  incoming_calls: number;
  outgoing_calls: number;
  team_calls: number;
  answered_calls: number;
  unanswered_calls: number;
  incoming_answered_calls: number;
  missed_calls: number;
  answer_rate: number | null;
  incoming_answer_rate: number | null;
  total_talk_time_ms: number;
  avg_answer_time_ms: number | null;
  max_answer_time_ms: number | null;
  avg_talk_time_ms: number | null;
}

export interface ChannelPerformanceResponse {
  period: AnalyticsPeriod;
  channels: ChannelPerformanceRow[];
}

export type MemberPerformanceSortField =
  | "total_calls"
  | "answered_calls"
  | "unanswered_calls"
  | "answer_rate"
  | "total_talk_time_ms"
  | "avg_talk_time_ms"
  | "avg_answer_time_ms"
  | "max_answer_time_ms";

export interface GetMemberPerformanceRequest {
  from: string;
  to: string;
  timezone?: string;
  channel_ids?: string[];
  category?: (CallCategory | string)[];
  outcome?: (CallOutcome | string)[];
  tag_ids?: string[];
  sort_by?: MemberPerformanceSortField;
  sort_dir?: AnalyticsSortDir;
  limit?: number;
}

export interface MemberPerformanceRow {
  user_id: string;
  total_calls: number;
  answered_calls: number;
  unanswered_calls: number;
  answer_rate: number | null;
  total_talk_time_ms: number;
  avg_talk_time_ms: number | null;
  avg_answer_time_ms: number | null;
  max_answer_time_ms: number | null;
}

export interface MemberPerformanceResponse {
  period: AnalyticsPeriod;
  members: MemberPerformanceRow[];
}

export interface GetAnalyticsDirectoryRequest {
  channel_ids?: string[];
}

export interface AnalyticsDirectoryUser {
  id: string;
  first_name: string | null;
  last_name: string | null;
  extension: string | null;
  avatar_path: string | null;
}

export interface AnalyticsDirectoryChannel {
  id: string;
  name: string;
}

export interface GetChargesSummaryRequest {
  from: string;
  to: string;
  timezone?: string;
  channel_ids?: string[];
  category?: (ChargeCategory | string)[];
  granularity?: AnalyticsGranularity;
  compare?: boolean;
  include_series?: boolean;
}

export interface ChargesSummaryTotals {
  total_amount: string;
  incoming_amount: string;
  outgoing_amount: string;
  charge_count: number;
  talk_time_ms: number;
}

export interface ChargesSummarySeriesBucket {
  start: string;
  end: string;
  total_amount: string;
  incoming_amount: string;
  outgoing_amount: string;
  charge_count: number;
  talk_time_ms: number;
}

export interface ChargesByChannelRow {
  channel_id: string;
  charge_count: number;
  talk_time_ms: number;
  incoming_amount: string;
  outgoing_amount: string;
  total_amount: string;
}

export interface ChargesSummaryResponse {
  period: AnalyticsSeriesPeriod;
  previous_period: AnalyticsDateWindow | null;
  currency_code: string;
  totals: ChargesSummaryTotals;
  previous_totals: ChargesSummaryTotals | null;
  series: ChargesSummarySeriesBucket[];
  by_channel: ChargesByChannelRow[];
}
