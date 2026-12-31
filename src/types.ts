export type TypecallEnvironment = "production" | "development";

export interface AdminSdkOptions {
  /**
   * API key used to authenticate server-to-server requests with the Typecall Admin API.
   */
  apiKey?: string;

  /**
   * Access token (JWT) used for user / browser session authentication.
   */
  accessToken?: string;

  /**
   * Environment preset to use. Defaults to "production".
   * - "production": https://rest.typecall.com and https://account.typecall.com
   * - "development": https://rest.typecall.dev and https://account.typecall.dev
   * @default "production"
   */
  environment?: TypecallEnvironment;

  /**
   * Base URL for the Typecall Admin API.
   * If not provided, defaults to the URL for the selected environment.
   */
  baseUrl?: string;

  /**
   * Base URL for the Typecall Account Service.
   * If not provided, defaults to the URL for the selected environment.
   */
  accountUrl?: string;

  /**
   * Optional custom fetch implementation (defaults to global fetch).
   */
  fetch?: typeof fetch;

  /**
   * Request timeout in milliseconds.
   * @default 30000
   */
  timeoutMs?: number;

  /**
   * Additional default headers to send with every request.
   */
  headers?: Record<string, string>;

  /**
   * Enable automatic Ably realtime subscriptions for workspace cache invalidation.
   * Defaults to `true` in browser environments using user session auth, and `false`
   * for API key or non-browser environments.
   */
  realtime?: boolean;

  /**
   * Trailing debounce window in milliseconds for coalescing burst realtime
   * reload events per resource store.
   * @default 250
   */
  realtimeDebounceMs?: number;

  /**
   * Optional custom Ably Realtime client factory (primarily for testing).
   */
  realtimeFactory?: import("./realtime.js").RealtimeClientFactory;
}

export interface RequestOptions extends Omit<RequestInit, "headers"> {
  headers?: Record<string, string>;
  query?: Record<string, string | number | boolean | undefined>;
}

export type {
  AnalyticsDateWindow,
  AnalyticsDirectoryChannel,
  AnalyticsDirectoryUser,
  AnalyticsGranularity,
  AnalyticsPeriod,
  AnalyticsSeriesPeriod,
  AnalyticsSortDir,
  CallCharge,
  CallLogsSortField,
  CallsActivityBucket,
  CallsActivityResponse,
  CallsSummaryOutcomeBucket,
  CallsSummaryResponse,
  CallsSummarySeriesBucket,
  CallsSummaryTotals,
  ChannelPerformanceResponse,
  ChannelPerformanceRow,
  ChannelPerformanceSortField,
  ChargesByChannelRow,
  ChargesSummaryResponse,
  ChargesSummarySeriesBucket,
  ChargesSummaryTotals,
  ExportCallLogsRequest,
  GetAnalyticsDirectoryRequest,
  GetCallLogsRequest,
  GetCallsActivityRequest,
  GetCallsSummaryRequest,
  GetChannelPerformanceRequest,
  GetChargesSummaryRequest,
  GetMemberPerformanceRequest,
  MemberPerformanceResponse,
  MemberPerformanceRow,
  MemberPerformanceSortField,
} from "./fabric/services/rest/dto/analytics.js";
export type { PaginatedCallLogsResponse } from "./fabric/services/rest/client/analytics.js";

export type {
  AuditEvent,
  AuditEventType,
  AuditFieldChange,
  AuditLog,
  AuditLogCategory,
  AuditLogSortDir,
  AuditLogSortField,
  EntityChangeEvent,
  ExportAuditLogsRequest,
  ListAuditLogsRequest,
  PaginatedAuditLogsResponse,
} from "./fabric/services/rest/dto/audit_log.js";

export type {
  WallboardCallMetricSnapshot,
  WallboardLeaderboardRow,
  WallboardMemberLeaderboardSnapshot,
  WallboardSnapshot,
  WallboardSnapshotPeriod,
  WallboardWidgetSnapshot,
} from "./fabric/services/rest/dto/wallboard.js";

export type { Domain } from "./fabric/domains/account/domain.js";
export type { Invitation } from "./fabric/domains/account/invitation.js";
export {
  expectedDomainTxtRecord,
  type CreateDomainRequest,
  type UpdateDomainRequest,
} from "./fabric/services/rest/dto/domain.js";
export type {
  AcceptInvitationResponse,
  CreateInvitationRequest,
} from "./fabric/services/rest/dto/invitation.js";
export type {
  CreateUserRequest,
  PartialConsoleNotificationPreferences,
  PartialNotificationChannelPreference,
  PartialNotificationPreferences,
  PartialUserPreferences,
  RestoreUserAccessRequest,
  UpdateUserRequest,
  UserLookupAccountSummary,
  UserLookupMatchType,
  UserLookupResponse,
} from "./fabric/services/rest/dto/user.js";
export type {
  AblyTokenRequest,
  AccountFileDownloadLink,
  AccountFileUploadLink,
  AccountManagedBy,
  AccountSecuritySummary,
  SecurityPortalSection,
} from "./fabric/services/account/account.js";
export type {
  AgentTestCompletedEvent,
  AgentTestDeltaEvent,
  AgentTestStatusEvent,
  AgentTestStreamHandlers,
  AgentTestStreamSubscription,
  AgentTestSubscriptionParams,
  ConsoleUpdateEventName,
  RealtimeChannelLike,
  RealtimeClientFactory,
  RealtimeClientLike,
  RealtimeConnectionState,
  RealtimeMessageLike,
  WorkspaceUpdateListener,
  WorkspaceUpdatePayload,
} from "./realtime.js";
export type {
  AgentTestSource,
  AgentTestStatus,
  AskAgentRequest,
  AskAgentResponse,
} from "./fabric/services/rest/dto/agent.js";
export type {
  ConsoleNotificationPreferences,
  DateFormat,
  NotificationChannelPreference,
  NotificationPreferences,
  UserPreferences,
} from "./fabric/common/user.js";
export type { WorkspaceJoinResult } from "./fabric/services/rest/dto/workspace.js";
export type {
  AutomationLog,
  AutomationLogAction,
  AutomationLogHttpPayload,
  AutomationLogPayload,
  AutomationLogPayloadType,
  AutomationLogStatus,
} from "./fabric/domains/workspace/automation_log.js";
export type {
  ListAutomationLogsRequest,
  PaginatedAutomationLogsResponse,
} from "./fabric/services/rest/dto/automation.js";
