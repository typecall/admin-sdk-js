// DO NOT EDIT — auto-generated

import type { CallCategory, CallOutcome } from "../../common/call.js";
import type { EntityDeleted } from "../../common/entity.js";

export type WallboardTheme = "Dark" | "Light" | "System";

export type WallboardTimeRange = "Today" | "ThisWeek" | "ThisMonth";

export type WallboardOrientation = "Landscape" | "Portrait";

export type WallboardLayoutMode = "Auto" | "Custom";

export type WallboardCallMetric =
  | "TotalCalls"
  | "AnsweredCalls"
  | "UnansweredCalls"
  | "TotalTalkTime"
  | "AverageTalkTime"
  | "AverageAnswerTime"
  | "MaxAnswerTime"
  | "AnswerRate";

export type WallboardWidgetType = "CallMetric" | "MemberLeaderboard";

export interface WallboardCallFilter {
  categories: CallCategory[];
  outcomes: CallOutcome[];
  tag_ids: string[];
}

export interface WallboardWidgetLayout {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface WallboardCallMetricWidget {
  id: string;
  layout: WallboardWidgetLayout;
  title?: string | null;
  metric: WallboardCallMetric;
  filter?: WallboardCallFilter | null;
  time_range?: WallboardTimeRange | null;
}

export interface WallboardMemberLeaderboardWidget {
  id: string;
  layout: WallboardWidgetLayout;
  title?: string | null;
  metric: WallboardCallMetric;
  filter?: WallboardCallFilter | null;
  time_range?: WallboardTimeRange | null;
  limit: number;
}

export type WallboardWidget =
  | { widget_type: "CallMetric"; widget: WallboardCallMetricWidget }
  | {
      widget_type: "MemberLeaderboard";
      widget: WallboardMemberLeaderboardWidget;
    };

export interface WallboardPage {
  id: string;
  name: string;
  layout_mode: WallboardLayoutMode;
  time_range?: WallboardTimeRange | null;
  display_duration_ms?: number | null;
  widgets: WallboardWidget[];
}

export interface Wallboard {
  id: string;
  workspace_id: string;
  name: string;
  timezone: string;
  theme: WallboardTheme;
  time_range: WallboardTimeRange;
  orientation: WallboardOrientation;
  display_duration_ms: number;
  pages: WallboardPage[];
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
}

export type WallboardEvent =
  | { event_type: "Upserted"; payload: Wallboard }
  | { event_type: "Deleted"; payload: EntityDeleted };

export type WallboardEventType = "Upserted" | "Deleted";
