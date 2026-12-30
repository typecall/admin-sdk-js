import type { FetchFn } from "../account/client.js";
import {
  RestError,
  NotFoundError,
  ConflictError,
  BillingError,
  parseBillingError,
  isNotFoundError,
  isConflictError,
  isBillingError,
  type BillingErrorCode,
  type ConflictReason,
  type ConflictType,
  type EntityReference,
  type InUseConflict,
  type SeatAvailabilityChangedConflict,
  type SoleOwnerConflict,
} from "./errors.js";
import type { RestTransport } from "./client/base.js";
import { AgentsClient } from "./client/agents.js";
import { UsersClient } from "./client/users.js";
import { ChannelsClient } from "./client/channels.js";
import { ChannelAgentsClient } from "./client/channel_agents.js";
import { ChannelNumbersClient } from "./client/channel_numbers.js";
import { ChannelUsersClient } from "./client/channel_users.js";
import { PhonesClient } from "./client/phones.js";
import { PhoneNumbersClient } from "./client/phone_numbers.js";
import { BusinessHoursClient } from "./client/business_hours.js";
import { TagsClient } from "./client/tags.js";
import { DomainsClient } from "./client/domains.js";
import { InvitationsClient } from "./client/invitations.js";
import { WorkspaceClient } from "./client/workspace.js";
import { FilesClient } from "./client/files.js";
import { PromptsClient } from "./client/prompts.js";
import { VoicesClient } from "./client/voices.js";
import { InvoicesClient } from "./client/invoices.js";
import { PaymentsClient } from "./client/payments.js";
import { PaymentMethodsClient } from "./client/payment_methods.js";
import { SubscriptionsClient } from "./client/subscriptions.js";
import { AnalyticsClient } from "./client/analytics.js";
import { AuditLogsClient } from "./client/audit_logs.js";
import { AutomationsClient } from "./client/automations.js";
import { IntegrationsClient } from "./client/integrations.js";
import { IntegrationChannelsClient } from "./client/integration_channels.js";
import { KnowledgeSourcesClient } from "./client/knowledge_sources.js";
import { KnowledgeSourceChannelsClient } from "./client/knowledge_source_channels.js";
import { ServiceAccountsClient } from "./client/service_accounts.js";
import { WallboardsClient } from "./client/wallboards.js";
import { WallboardChannelsClient } from "./client/wallboard_channels.js";
import { WebWidgetsClient } from "./client/web_widgets.js";

export type RefreshTokenFn = () => Promise<string | void | undefined>;

export interface WorkspaceRestClientConfig {
  baseUrl: string;
  getAccessToken: () => string | undefined;
  getWorkspaceId: () => string | undefined;
  refreshAccessToken?: RefreshTokenFn;
  fetch?: FetchFn;
}

export class WorkspaceRestClient implements RestTransport {
  private baseUrl: string;
  private getAccessToken: () => string | undefined;
  private getWorkspaceId: () => string | undefined;
  private refreshAccessToken?: RefreshTokenFn;
  private fetchFn: FetchFn;
  private refreshPromise: Promise<string | void | undefined> | null = null;

  readonly agents: AgentsClient;
  readonly users: UsersClient;
  readonly channels: ChannelsClient;
  readonly channelAgents: ChannelAgentsClient;
  readonly channelNumbers: ChannelNumbersClient;
  readonly channelUsers: ChannelUsersClient;
  readonly phones: PhonesClient;
  readonly phoneNumbers: PhoneNumbersClient;
  readonly businessHours: BusinessHoursClient;
  readonly tags: TagsClient;
  readonly domains: DomainsClient;
  readonly invitations: InvitationsClient;
  readonly workspace: WorkspaceClient;
  readonly files: FilesClient;
  readonly prompts: PromptsClient;
  readonly voices: VoicesClient;
  readonly invoices: InvoicesClient;
  readonly payments: PaymentsClient;
  readonly paymentMethods: PaymentMethodsClient;
  readonly subscriptions: SubscriptionsClient;
  readonly analytics: AnalyticsClient;
  readonly auditLogs: AuditLogsClient;
  readonly automations: AutomationsClient;
  readonly integrations: IntegrationsClient;
  readonly integrationChannels: IntegrationChannelsClient;
  readonly knowledgeSources: KnowledgeSourcesClient;
  readonly knowledgeSourceChannels: KnowledgeSourceChannelsClient;
  readonly serviceAccounts: ServiceAccountsClient;
  readonly wallboards: WallboardsClient;
  readonly wallboardChannels: WallboardChannelsClient;
  readonly webWidgets: WebWidgetsClient;

  constructor(config: WorkspaceRestClientConfig) {
    this.baseUrl = config.baseUrl.replace(/\/+$/, "");
    this.getAccessToken = config.getAccessToken;
    this.getWorkspaceId = config.getWorkspaceId;
    this.refreshAccessToken = config.refreshAccessToken;
    this.fetchFn = config.fetch ?? globalThis.fetch.bind(globalThis);

    this.agents = new AgentsClient(this);
    this.users = new UsersClient(this);
    this.channels = new ChannelsClient(this);
    this.channelAgents = new ChannelAgentsClient(this);
    this.channelNumbers = new ChannelNumbersClient(this);
    this.channelUsers = new ChannelUsersClient(this);
    this.phones = new PhonesClient(this);
    this.phoneNumbers = new PhoneNumbersClient(this);
    this.businessHours = new BusinessHoursClient(this);
    this.tags = new TagsClient(this);
    this.domains = new DomainsClient(this);
    this.invitations = new InvitationsClient(this);
    this.workspace = new WorkspaceClient(this);
    this.files = new FilesClient(this);
    this.prompts = new PromptsClient(this);
    this.voices = new VoicesClient(this);
    this.invoices = new InvoicesClient(this);
    this.payments = new PaymentsClient(this);
    this.paymentMethods = new PaymentMethodsClient(this);
    this.subscriptions = new SubscriptionsClient(this);
    this.analytics = new AnalyticsClient(this);
    this.auditLogs = new AuditLogsClient(this);
    this.automations = new AutomationsClient(this);
    this.integrations = new IntegrationsClient(this);
    this.integrationChannels = new IntegrationChannelsClient(this);
    this.knowledgeSources = new KnowledgeSourcesClient(this);
    this.knowledgeSourceChannels = new KnowledgeSourceChannelsClient(this);
    this.serviceAccounts = new ServiceAccountsClient(this);
    this.wallboards = new WallboardsClient(this);
    this.wallboardChannels = new WallboardChannelsClient(this);
    this.webWidgets = new WebWidgetsClient(this);
  }

  clearCaches(): void {
    this.agents.clearCache();
    this.users.clearCache();
    this.channels.clearCache();
    this.channelAgents.clearCache();
    this.channelNumbers.clearCache();
    this.channelUsers.clearCache();
    this.phones.clearCache();
    this.phoneNumbers.clearCache();
    this.businessHours.clearCache();
    this.tags.clearCache();
    this.domains.clearCache();
    this.invitations.clearCache();
    this.workspace.clearCache();
    this.files.clearCache();
    this.prompts.clearCache();
    this.voices.clearCache();
    this.invoices.clearCache();
    this.payments.clearCache();
    this.paymentMethods.clearCache();
    this.subscriptions.clearCache();
    this.automations.clearCache();
    this.integrations.clearCache();
    this.integrationChannels.clearCache();
    this.knowledgeSources.clearCache();
    this.knowledgeSourceChannels.clearCache();
    this.serviceAccounts.clearCache();
    this.wallboards.clearCache();
    this.wallboardChannels.clearCache();
    this.webWidgets.clearCache();
  }

  private async refreshToken(): Promise<string | void | undefined> {
    if (!this.refreshAccessToken) {
      return undefined;
    }
    if (!this.refreshPromise) {
      this.refreshPromise = (async () => {
        try {
          return await this.refreshAccessToken!();
        } finally {
          this.refreshPromise = null;
        }
      })();
    }
    return this.refreshPromise;
  }

  private async execute(
    path: string,
    init: RequestInit = {},
    overrideToken?: string,
    isRetry = false,
  ): Promise<Response> {
    const token = overrideToken ?? this.getAccessToken();
    const workspaceId = this.getWorkspaceId();

    const headers: Record<string, string> = {
      ...(init.body && typeof init.body === "string"
        ? { "Content-Type": "application/json" }
        : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(workspaceId ? { "X-Workspace-ID": workspaceId } : {}),
      ...((init.headers as Record<string, string>) || {}),
    };

    const res = await this.fetchFn(`${this.baseUrl}${path}`, {
      ...init,
      headers,
    });

    if (res.status === 401 && !isRetry && this.refreshAccessToken) {
      try {
        const refreshedToken = await this.refreshToken();
        const nextToken =
          typeof refreshedToken === "string" && refreshedToken.length > 0
            ? refreshedToken
            : undefined;
        return await this.execute(path, init, nextToken, true);
      } catch (refreshErr) {
        throw refreshErr;
      }
    }

    if (!res.ok) {
      const errorText = await res.text().catch(() => "");
      if (res.status === 404) {
        throw new NotFoundError(res.statusText, errorText);
      }
      if (res.status === 409) {
        throw new ConflictError(res.statusText, errorText);
      }
      if (res.status === 402 || res.status === 403) {
        const billing = parseBillingError(errorText);
        if (billing) {
          throw new BillingError(
            res.status,
            billing.code,
            res.statusText,
            errorText,
            billing.message,
          );
        }
      }
      throw new RestError(res.status, res.statusText, errorText);
    }

    return res;
  }

  async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const res = await this.execute(path, {
      ...init,
      headers: {
        Accept: "application/json",
        ...((init.headers as Record<string, string>) || {}),
      },
    });

    if (res.status === 204) {
      return undefined as T;
    }

    return (await res.json()) as T;
  }

  async requestData<T>(path: string, init: RequestInit = {}): Promise<T> {
    const res = await this.request<{ data: T }>(path, init);
    return res.data;
  }

  async requestBlob(path: string, init: RequestInit = {}): Promise<Blob> {
    const res = await this.execute(path, init);
    return res.blob();
  }
}

export {
  RestError,
  NotFoundError,
  ConflictError,
  BillingError,
  isNotFoundError,
  isConflictError,
  isBillingError,
};
export type {
  BillingErrorCode,
  ConflictReason,
  ConflictType,
  EntityReference,
  InUseConflict,
  SeatAvailabilityChangedConflict,
  SoleOwnerConflict,
};
