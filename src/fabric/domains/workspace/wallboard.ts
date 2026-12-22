// DO NOT EDIT — auto-generated

import type { EntityDeleted } from "../../common/entity.js";

export type WallboardTheme = "Dark" | "Light" | "System";

export type WallboardTimeRange = "Today";

export type WallboardWidgetType = "TotalCalls";

export interface WallboardWidgetLayout {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface WallboardTotalCallsWidget {
  id: string;
  layout: WallboardWidgetLayout;
}

export type WallboardWidget = { widget_type: "TotalCalls"; widget: WallboardTotalCallsWidget };

export interface Wallboard {
  id: string;
  workspace_id: string;
  name: string;
  timezone: string;
  theme: WallboardTheme;
  time_range: WallboardTimeRange;
  widgets: WallboardWidget[];
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
}

export type WallboardEvent =
  | { event_type: "Upserted"; payload: Wallboard }
  | { event_type: "Deleted"; payload: EntityDeleted };

export type WallboardEventType = "Upserted" | "Deleted";
