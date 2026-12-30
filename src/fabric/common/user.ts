// DO NOT EDIT — auto-generated

import type { LanguageCode } from "./language.js";

export type UserAvailability =
  | "Available"
  | "Busy"
  | "DoNotDisturb"
  | "BeRightBack"
  | "AppearAway"
  | "AppearOffline";

export type UserRole = "Owner" | "Admin" | "Member" | "Guest";

export type DateFormat = "DayMonthYear" | "MonthDayYear" | "YearMonthDay";

export interface NotificationChannelPreference {
  in_app: boolean;
  email: boolean;
}

export interface ConsoleNotificationPreferences {
  access: NotificationChannelPreference;
  workspace: NotificationChannelPreference;
}

export interface NotificationPreferences {
  console?: ConsoleNotificationPreferences | null;
}

export interface UserPreferences {
  language?: LanguageCode | null;
  date_format?: DateFormat | null;
  notifications?: NotificationPreferences | null;
}
