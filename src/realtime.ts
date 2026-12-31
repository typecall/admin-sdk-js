import {
  createClient as createAblyClient,
  type ClientOptions as AblyClientOptions,
} from "@ably/pubsub-device";
import { atom, type ReadableAtom, type WritableAtom } from "nanostores";
import type { AblyTokenRequest } from "./fabric/services/account/account.js";
import type {
  AgentTestSource,
  AgentTestStatus,
} from "./fabric/services/rest/dto/agent.js";
import type { WorkspaceRestClient } from "./fabric/services/rest/client.js";

export const CONSOLE_UPDATE_EVENTS = [
  "AgentsChanged",
  "AutomationsChanged",
  "BusinessHoursChanged",
  "ChannelAgentsChanged",
  "ChannelNumbersChanged",
  "ChannelsChanged",
  "ChannelUsersChanged",
  "DomainsChanged",
  "IntegrationChannelsChanged",
  "IntegrationsChanged",
  "InvitationsChanged",
  "InvoicesChanged",
  "KnowledgeSourceChannelsChanged",
  "KnowledgeSourcesChanged",
  "PaymentMethodsChanged",
  "PaymentsChanged",
  "PhoneNumbersChanged",
  "PhonesChanged",
  "PromptsChanged",
  "ServiceAccountsChanged",
  "SubscriptionsChanged",
  "TagsChanged",
  "UsersChanged",
  "VoicesChanged",
  "WallboardChannelsChanged",
  "WallboardsChanged",
  "WebWidgetsChanged",
  "WorkspaceChanged",
] as const;

export type ConsoleUpdateEventName = (typeof CONSOLE_UPDATE_EVENTS)[number];

export type RealtimeConnectionState =
  | "idle"
  | "initialized"
  | "connecting"
  | "connected"
  | "disconnected"
  | "suspended"
  | "closing"
  | "closed"
  | "failed";

export interface WorkspaceUpdatePayload {
  event: string;
  workspaceId: string;
  data?: unknown;
}

export type WorkspaceUpdateListener = (payload: WorkspaceUpdatePayload) => void;

export interface AgentTestStatusEvent {
  workspace_id: string;
  conversation_id: string;
  message_id: string;
  agent_id: string;
  status: AgentTestStatus;
  step?: string;
  error?: string;
  position: number;
}

export interface AgentTestDeltaEvent {
  workspace_id: string;
  conversation_id: string;
  message_id: string;
  agent_id: string;
  delta: string;
  position: number;
}

export interface AgentTestCompletedEvent {
  workspace_id: string;
  conversation_id: string;
  message_id: string;
  agent_id: string;
  content: string;
  steps: string[];
  response_style: string;
  sources: AgentTestSource[];
  position: number;
}

export interface AgentTestStreamHandlers {
  onStatus?: (event: AgentTestStatusEvent) => void;
  onDelta?: (event: AgentTestDeltaEvent) => void;
  onCompleted?: (event: AgentTestCompletedEvent) => void;
  onError?: (error: string, event?: AgentTestStatusEvent) => void;
}

export interface AgentTestSubscriptionParams {
  accountId?: string;
  workspaceId: string;
  conversationId: string;
  messageId?: string;
  handlers: AgentTestStreamHandlers;
}

export interface AgentTestStreamSubscription {
  setMessageId(messageId: string): void;
  unsubscribe(): void;
}

interface InternalAgentTestSubscription {
  workspaceId: string;
  conversationId: string;
  messageId: string | null;
  lastPosition: number;
  handlers: AgentTestStreamHandlers;
  active: boolean;
}

export interface RealtimeMessageLike {
  name?: string;
  data?: unknown;
}

export interface RealtimeChannelLike {
  subscribe(listener: (message: RealtimeMessageLike) => void): unknown;
  unsubscribe(listener?: (message: RealtimeMessageLike) => void): unknown;
  detach(): Promise<void> | unknown;
}

export interface RealtimeConnectionStateChangeLike {
  current: string;
}

export interface RealtimeConnectionLike {
  state: string;
  on(listener: (stateChange: RealtimeConnectionStateChangeLike) => void): void;
  off?(
    listener?: (stateChange: RealtimeConnectionStateChangeLike) => void,
  ): void;
}

export interface RealtimeClientLike {
  connection: RealtimeConnectionLike;
  channels: {
    get(name: string): RealtimeChannelLike;
    release(name: string): void;
  };
  auth: {
    authorize(tokenParams?: unknown, authOptions?: unknown): Promise<unknown>;
  };
  close(): void;
}

export type RealtimeClientFactory = (
  options: AblyClientOptions,
) => RealtimeClientLike;

export interface RealtimeClientConfig {
  restClient: WorkspaceRestClient;
  getAblyToken: () => Promise<AblyTokenRequest>;
  debounceMs?: number;
  realtimeFactory?: RealtimeClientFactory;
}

interface ResourceReloadHandler {
  isLoaded: () => boolean;
  reload: () => Promise<unknown>;
}

const DEFAULT_DEBOUNCE_MS = 250;

export function workspaceUpdatesChannelName(workspaceId: string): string {
  return `uc:console:workspace:${workspaceId}:updates`;
}

export function accountUpdatesChannelName(accountId: string): string {
  return `uc:console:account:${accountId}:updates`;
}

export class RealtimeClient {
  private readonly restClient: WorkspaceRestClient;
  private readonly getAblyToken: () => Promise<AblyTokenRequest>;
  private readonly debounceMs: number;
  private readonly realtimeFactory: RealtimeClientFactory;
  private readonly reloadHandlers: Record<
    ConsoleUpdateEventName,
    ResourceReloadHandler
  >;

  private ablyClient: RealtimeClientLike | null = null;
  private subscribedWorkspaceId: string | null = null;
  private subscribedChannelName: string | null = null;
  private subscribedChannel: RealtimeChannelLike | null = null;
  private channelListener: ((message: RealtimeMessageLike) => void) | null =
    null;

  private subscribedAccountId: string | null = null;
  private subscribedAccountChannelName: string | null = null;
  private subscribedAccountChannel: RealtimeChannelLike | null = null;
  private accountChannelListener:
    ((message: RealtimeMessageLike) => void) | null = null;
  private readonly agentTestSubscriptions =
    new Set<InternalAgentTestSubscription>();

  private readonly _connectionState: WritableAtom<RealtimeConnectionState> =
    atom("idle");
  readonly $connectionState: ReadableAtom<RealtimeConnectionState> =
    this._connectionState;

  private readonly updateListeners = new Set<WorkspaceUpdateListener>();
  private readonly debounceTimers = new Map<
    string,
    ReturnType<typeof setTimeout>
  >();
  private readonly inFlight = new Set<string>();
  private readonly pendingAfterInFlight = new Set<string>();

  constructor(config: RealtimeClientConfig) {
    this.restClient = config.restClient;
    this.getAblyToken = config.getAblyToken;
    this.debounceMs = config.debounceMs ?? DEFAULT_DEBOUNCE_MS;
    this.realtimeFactory =
      config.realtimeFactory ??
      ((options) => createAblyClient(options) as unknown as RealtimeClientLike);

    const rest = this.restClient;
    this.reloadHandlers = {
      AgentsChanged: {
        isLoaded: () => rest.agents.loaded,
        reload: () => rest.agents.load(true),
      },
      AutomationsChanged: {
        isLoaded: () => rest.automations.loaded,
        reload: () => rest.automations.load(true),
      },
      BusinessHoursChanged: {
        isLoaded: () => rest.businessHours.loaded,
        reload: () => rest.businessHours.load(true),
      },
      ChannelAgentsChanged: {
        isLoaded: () => rest.channelAgents.loaded,
        reload: () => rest.channelAgents.load(true),
      },
      ChannelNumbersChanged: {
        isLoaded: () => rest.channelNumbers.loaded,
        reload: () => rest.channelNumbers.load(true),
      },
      ChannelsChanged: {
        isLoaded: () => rest.channels.loaded,
        reload: () => rest.channels.load(true),
      },
      ChannelUsersChanged: {
        isLoaded: () => rest.channelUsers.loaded,
        reload: () => rest.channelUsers.load(true),
      },
      DomainsChanged: {
        isLoaded: () => rest.domains.loaded,
        reload: () => rest.domains.load(true),
      },
      IntegrationChannelsChanged: {
        isLoaded: () => rest.integrationChannels.loaded,
        reload: () => rest.integrationChannels.load(true),
      },
      IntegrationsChanged: {
        isLoaded: () => rest.integrations.loaded,
        reload: () => rest.integrations.load(true),
      },
      InvitationsChanged: {
        isLoaded: () => rest.invitations.loaded,
        reload: () => rest.invitations.load(true),
      },
      InvoicesChanged: {
        isLoaded: () => rest.invoices.loaded,
        reload: () => rest.invoices.load(true),
      },
      KnowledgeSourceChannelsChanged: {
        isLoaded: () => rest.knowledgeSourceChannels.loaded,
        reload: () => rest.knowledgeSourceChannels.load(true),
      },
      KnowledgeSourcesChanged: {
        isLoaded: () => rest.knowledgeSources.loaded,
        reload: () => rest.knowledgeSources.load(true),
      },
      PaymentMethodsChanged: {
        isLoaded: () => rest.paymentMethods.loaded,
        reload: () => rest.paymentMethods.load(true),
      },
      PaymentsChanged: {
        isLoaded: () => rest.payments.loaded,
        reload: () => rest.payments.load(true),
      },
      PhoneNumbersChanged: {
        isLoaded: () => rest.phoneNumbers.loaded,
        reload: () => rest.phoneNumbers.load(true),
      },
      PhonesChanged: {
        isLoaded: () => rest.phones.loaded,
        reload: () => rest.phones.load(true),
      },
      PromptsChanged: {
        isLoaded: () => rest.prompts.loaded,
        reload: () => rest.prompts.load(true),
      },
      ServiceAccountsChanged: {
        isLoaded: () => rest.serviceAccounts.loaded,
        reload: () => rest.serviceAccounts.load(true),
      },
      SubscriptionsChanged: {
        isLoaded: () =>
          rest.subscriptions.current() !== null ||
          rest.subscriptions.currentSeats() !== null,
        reload: async () => {
          const tasks: Promise<unknown>[] = [];
          if (rest.subscriptions.current() !== null) {
            tasks.push(rest.subscriptions.get(true));
          }
          if (rest.subscriptions.currentSeats() !== null) {
            tasks.push(rest.subscriptions.seats(true));
          }
          await Promise.allSettled(tasks);
        },
      },
      TagsChanged: {
        isLoaded: () => rest.tags.loaded,
        reload: () => rest.tags.load(true),
      },
      UsersChanged: {
        isLoaded: () => rest.users.loaded,
        reload: () => rest.users.load(true),
      },
      VoicesChanged: {
        isLoaded: () => rest.voices.loaded,
        reload: () => rest.voices.load(true),
      },
      WallboardChannelsChanged: {
        isLoaded: () => rest.wallboardChannels.loaded,
        reload: () => rest.wallboardChannels.load(true),
      },
      WallboardsChanged: {
        isLoaded: () => rest.wallboards.loaded,
        reload: () => rest.wallboards.load(true),
      },
      WebWidgetsChanged: {
        isLoaded: () => rest.webWidgets.loaded,
        reload: () => rest.webWidgets.load(true),
      },
      WorkspaceChanged: {
        isLoaded: () => rest.workspace.current() !== null,
        reload: () => rest.workspace.get(true),
      },
    };
  }

  get connectionState(): RealtimeConnectionState {
    return this._connectionState.get();
  }

  get activeWorkspaceId(): string | null {
    return this.subscribedWorkspaceId;
  }

  get activeAccountId(): string | null {
    return this.subscribedAccountId;
  }

  /**
   * Returns the underlying Ably Realtime instance if connected.
   */
  getAblyClient(): RealtimeClientLike | null {
    return this.ablyClient;
  }

  /**
   * Ensures an Ably Realtime connection exists and returns it.
   */
  connect(): RealtimeClientLike {
    if (this.ablyClient) {
      return this.ablyClient;
    }

    const client = this.realtimeFactory({
      autoConnect: true,
      authCallback: (_tokenParams, callback) => {
        this.getAblyToken()
          .then((tokenRequest) => {
            callback(null, tokenRequest);
          })
          .catch((err: unknown) => {
            const message =
              err instanceof Error ? err.message : "Failed to fetch Ably token";
            callback(message, null);
          });
      },
    });

    this.ablyClient = client;
    this._connectionState.set(
      (client.connection.state as RealtimeConnectionState) || "initialized",
    );

    client.connection.on((stateChange) => {
      if (this.ablyClient !== client) return;
      this._connectionState.set(stateChange.current as RealtimeConnectionState);
    });

    return client;
  }

  /**
   * Subscribes to `uc:console:workspace:{workspaceId}:updates`, detaching any
   * previously subscribed workspace channel.
   */
  subscribeWorkspace(workspaceId: string): void {
    const normalizedId = workspaceId.trim();
    if (!normalizedId) {
      this.unsubscribeWorkspace();
      return;
    }

    if (
      this.subscribedWorkspaceId === normalizedId &&
      this.subscribedChannel !== null &&
      this.ablyClient !== null
    ) {
      return;
    }

    this.unsubscribeWorkspace();

    const client = this.connect();
    const channelName = workspaceUpdatesChannelName(normalizedId);
    const channel = client.channels.get(channelName);

    const listener = (message: RealtimeMessageLike) => {
      if (this.subscribedWorkspaceId !== normalizedId) {
        return;
      }

      const eventName = this.extractEventName(message);
      if (!eventName) {
        return;
      }

      for (const fn of this.updateListeners) {
        try {
          fn({
            event: eventName,
            workspaceId: normalizedId,
            data: message.data,
          });
        } catch {
          // Never let a listener exception break store synchronization.
        }
      }

      this.scheduleReload(eventName, normalizedId);
    };

    this.subscribedWorkspaceId = normalizedId;
    this.subscribedChannelName = channelName;
    this.subscribedChannel = channel;
    this.channelListener = listener;

    void channel.subscribe(listener);
  }

  /**
   * Unsubscribes from the current workspace updates channel without closing
   * the underlying Ably connection.
   */
  unsubscribeWorkspace(): void {
    this.clearPendingReloads();

    const channel = this.subscribedChannel;
    const channelName = this.subscribedChannelName;
    const listener = this.channelListener;
    const client = this.ablyClient;

    this.subscribedWorkspaceId = null;
    this.subscribedChannelName = null;
    this.subscribedChannel = null;
    this.channelListener = null;

    if (channel) {
      try {
        if (listener) {
          channel.unsubscribe(listener);
        } else {
          channel.unsubscribe();
        }
      } catch {
        // Ignore unsubscribe failures on already-closed channels.
      }

      try {
        const detachResult = channel.detach();
        if (
          detachResult &&
          typeof (detachResult as Promise<unknown>).catch === "function"
        ) {
          (detachResult as Promise<unknown>).catch(() => {});
        }
      } catch {
        // Ignore detach failures on already-closed channels.
      }
    }

    if (client && channelName) {
      try {
        client.channels.release(channelName);
      } catch {
        // Ignore release errors.
      }
    }
  }

  /**
   * Forces Ably to fetch a fresh TokenRequest via `authCallback`
   * (e.g., after joining or creating a new workspace).
   */
  async reauthorize(): Promise<void> {
    if (!this.ablyClient) {
      return;
    }
    await this.ablyClient.auth.authorize();
  }

  /**
   * Subscribes to `uc:console:account:{accountId}:updates` for private
   * account-scoped realtime events (such as agent test sandbox streams).
   * Remains attached across workspace switches; events are filtered by `workspace_id`.
   */
  subscribeAccount(accountId: string): void {
    const normalizedId = accountId.trim();
    if (!normalizedId) {
      this.unsubscribeAccount();
      return;
    }

    if (
      this.subscribedAccountId === normalizedId &&
      this.subscribedAccountChannel !== null &&
      this.ablyClient !== null
    ) {
      return;
    }

    this.unsubscribeAccount();

    const client = this.connect();
    const channelName = accountUpdatesChannelName(normalizedId);
    const channel = client.channels.get(channelName);

    const listener = (message: RealtimeMessageLike) => {
      if (this.subscribedAccountId !== normalizedId) {
        return;
      }
      this.handleAccountMessage(message);
    };

    this.subscribedAccountId = normalizedId;
    this.subscribedAccountChannelName = channelName;
    this.subscribedAccountChannel = channel;
    this.accountChannelListener = listener;

    void channel.subscribe(listener);
  }

  /**
   * Unsubscribes from the account updates channel without closing the Ably connection.
   */
  unsubscribeAccount(): void {
    for (const sub of this.agentTestSubscriptions) {
      sub.active = false;
    }
    this.agentTestSubscriptions.clear();

    const channel = this.subscribedAccountChannel;
    const channelName = this.subscribedAccountChannelName;
    const listener = this.accountChannelListener;
    const client = this.ablyClient;

    this.subscribedAccountId = null;
    this.subscribedAccountChannelName = null;
    this.subscribedAccountChannel = null;
    this.accountChannelListener = null;

    if (channel) {
      try {
        if (listener) {
          channel.unsubscribe(listener);
        } else {
          channel.unsubscribe();
        }
      } catch {
        // Ignore unsubscribe failures on already-closed channels.
      }

      try {
        const detachResult = channel.detach();
        if (
          detachResult &&
          typeof (detachResult as Promise<unknown>).catch === "function"
        ) {
          (detachResult as Promise<unknown>).catch(() => {});
        }
      } catch {
        // Ignore detach failures on already-closed channels.
      }
    }

    if (client && channelName) {
      try {
        client.channels.release(channelName);
      } catch {
        // Ignore release errors.
      }
    }
  }

  /**
   * Subscribes to streaming Agent Test Sandbox events for a specific workspace
   * and conversation on the account updates channel.
   */
  subscribeAgentTest(
    params: AgentTestSubscriptionParams,
  ): AgentTestStreamSubscription {
    const accountId = params.accountId ?? this.subscribedAccountId;
    if (accountId) {
      this.subscribeAccount(accountId);
    }

    const entry: InternalAgentTestSubscription = {
      workspaceId: params.workspaceId,
      conversationId: params.conversationId,
      messageId: params.messageId ?? null,
      lastPosition: -1,
      handlers: params.handlers,
      active: true,
    };

    this.agentTestSubscriptions.add(entry);

    return {
      setMessageId(messageId: string) {
        entry.messageId = messageId;
      },
      unsubscribe: () => {
        entry.active = false;
        this.agentTestSubscriptions.delete(entry);
      },
    };
  }

  /**
   * Unsubscribes from all workspace channels and closes the Ably connection.
   */
  disconnect(): void {
    this.unsubscribeWorkspace();
    this.unsubscribeAccount();

    const client = this.ablyClient;
    this.ablyClient = null;
    this._connectionState.set("idle");

    if (client) {
      try {
        client.close();
      } catch {
        // Ignore close failures.
      }
    }
  }

  /**
   * Registers a listener notified whenever a workspace update event arrives.
   * Returns an unsubscribe function.
   */
  onWorkspaceUpdate(listener: WorkspaceUpdateListener): () => void {
    this.updateListeners.add(listener);
    return () => {
      this.updateListeners.delete(listener);
    };
  }

  private handleAccountMessage(message: RealtimeMessageLike): void {
    const eventName = this.extractEventName(message);
    if (
      eventName !== "AgentTestStatus" &&
      eventName !== "AgentTestDelta" &&
      eventName !== "AgentTestCompleted"
    ) {
      return;
    }

    const raw =
      typeof message.data === "string"
        ? this.tryParseJson(message.data)
        : message.data;
    if (!raw || typeof raw !== "object") {
      return;
    }

    const payload = raw as Record<string, unknown>;
    const workspaceId =
      typeof payload.workspace_id === "string" ? payload.workspace_id : "";
    const conversationId =
      typeof payload.conversation_id === "string"
        ? payload.conversation_id
        : "";
    const messageId =
      typeof payload.message_id === "string" ? payload.message_id : "";
    const position =
      typeof payload.position === "number"
        ? payload.position
        : Number.MAX_SAFE_INTEGER;

    if (!workspaceId || !conversationId) {
      return;
    }

    for (const sub of Array.from(this.agentTestSubscriptions)) {
      if (!sub.active) continue;
      if (sub.workspaceId !== workspaceId) continue;
      if (sub.conversationId !== conversationId) continue;
      if (sub.messageId !== null && messageId && sub.messageId !== messageId) {
        continue;
      }
      if (position <= sub.lastPosition) {
        continue;
      }
      sub.lastPosition = position;

      try {
        if (eventName === "AgentTestStatus") {
          const statusEvent = payload as unknown as AgentTestStatusEvent;
          sub.handlers.onStatus?.(statusEvent);
          if (statusEvent.status === "failed") {
            sub.active = false;
            this.agentTestSubscriptions.delete(sub);
            sub.handlers.onError?.(
              statusEvent.error || "Agent test failed.",
              statusEvent,
            );
          }
        } else if (eventName === "AgentTestDelta") {
          sub.handlers.onDelta?.(payload as unknown as AgentTestDeltaEvent);
        } else if (eventName === "AgentTestCompleted") {
          sub.active = false;
          this.agentTestSubscriptions.delete(sub);
          sub.handlers.onCompleted?.(
            payload as unknown as AgentTestCompletedEvent,
          );
        }
      } catch {
        // Never allow a single subscriber error to break other listeners.
      }
    }
  }

  private tryParseJson(value: string): unknown {
    try {
      return JSON.parse(value);
    } catch {
      return null;
    }
  }

  private extractEventName(message: RealtimeMessageLike): string | null {
    if (typeof message.name === "string" && message.name.trim().length > 0) {
      return message.name.trim();
    }
    if (
      message.data &&
      typeof message.data === "object" &&
      "event" in message.data &&
      typeof (message.data as { event?: unknown }).event === "string"
    ) {
      return (message.data as { event: string }).event.trim() || null;
    }
    return null;
  }

  private scheduleReload(eventName: string, workspaceId: string): void {
    const handler =
      this.reloadHandlers[eventName as ConsoleUpdateEventName] ?? undefined;
    if (!handler || !handler.isLoaded()) {
      return;
    }

    const existing = this.debounceTimers.get(eventName);
    if (existing !== undefined) {
      clearTimeout(existing);
    }

    const timer = setTimeout(() => {
      this.debounceTimers.delete(eventName);
      void this.runReload(eventName, workspaceId, handler);
    }, this.debounceMs);

    this.debounceTimers.set(eventName, timer);
  }

  private async runReload(
    eventName: string,
    workspaceId: string,
    handler: ResourceReloadHandler,
  ): Promise<void> {
    if (this.subscribedWorkspaceId !== workspaceId || !handler.isLoaded()) {
      return;
    }

    if (this.inFlight.has(eventName)) {
      this.pendingAfterInFlight.add(eventName);
      return;
    }

    this.inFlight.add(eventName);
    try {
      await handler.reload();
    } catch {
      // Swallow transient refresh failures; subsequent events or user actions will retry.
    } finally {
      this.inFlight.delete(eventName);
      if (this.pendingAfterInFlight.has(eventName)) {
        this.pendingAfterInFlight.delete(eventName);
        if (this.subscribedWorkspaceId === workspaceId && handler.isLoaded()) {
          void this.runReload(eventName, workspaceId, handler);
        }
      }
    }
  }

  private clearPendingReloads(): void {
    for (const timer of this.debounceTimers.values()) {
      clearTimeout(timer);
    }
    this.debounceTimers.clear();
    this.pendingAfterInFlight.clear();
  }
}
