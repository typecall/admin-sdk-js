import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import type {
  ClientOptions as AblyClientOptions,
  TokenParams,
} from "@ably/pubsub-device";
import { TypecallAdmin } from "../src/client";
import {
  CONSOLE_UPDATE_EVENTS,
  accountUpdatesChannelName,
  workspaceUpdatesChannelName,
  type RealtimeChannelLike,
  type RealtimeClientFactory,
  type RealtimeClientLike,
  type RealtimeConnectionStateChangeLike,
  type RealtimeMessageLike,
} from "../src/realtime";

interface MockChannel extends RealtimeChannelLike {
  name: string;
  listeners: Set<(msg: RealtimeMessageLike) => void>;
  emit: (msg: RealtimeMessageLike) => void;
  detached: boolean;
}

interface MockAblyInstance extends RealtimeClientLike {
  options: AblyClientOptions;
  channelsMap: Map<string, MockChannel>;
  releasedChannels: string[];
  closed: boolean;
  authorizeCount: number;
  emitConnectionState: (state: string) => void;
}

function createMockAblyFactory() {
  const instances: MockAblyInstance[] = [];

  const factory: RealtimeClientFactory = (options) => {
    const channelsMap = new Map<string, MockChannel>();
    const releasedChannels: string[] = [];
    const connectionListeners = new Set<
      (stateChange: RealtimeConnectionStateChangeLike) => void
    >();

    const instance: MockAblyInstance = {
      options,
      channelsMap,
      releasedChannels,
      closed: false,
      authorizeCount: 0,
      connection: {
        state: "initialized",
        on(listener) {
          connectionListeners.add(listener);
        },
        off(listener) {
          if (listener) connectionListeners.delete(listener);
          else connectionListeners.clear();
        },
      },
      channels: {
        get(name: string) {
          let ch = channelsMap.get(name);
          if (!ch) {
            const listeners = new Set<(msg: RealtimeMessageLike) => void>();
            ch = {
              name,
              listeners,
              detached: false,
              subscribe(listener) {
                listeners.add(listener);
              },
              unsubscribe(listener) {
                if (listener) listeners.delete(listener);
                else listeners.clear();
              },
              detach: vi.fn(async () => {
                ch!.detached = true;
              }),
              emit(msg) {
                for (const fn of Array.from(listeners)) {
                  fn(msg);
                }
              },
            };
            channelsMap.set(name, ch);
          }
          return ch;
        },
        release(name: string) {
          releasedChannels.push(name);
        },
      },
      auth: {
        async authorize() {
          instance.authorizeCount += 1;
        },
      },
      close() {
        instance.closed = true;
        instance.emitConnectionState("closed");
      },
      emitConnectionState(state: string) {
        instance.connection.state = state;
        for (const fn of connectionListeners) {
          fn({ current: state });
        }
      },
    };

    instances.push(instance);
    return instance;
  };

  return { factory, instances };
}

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: status === 200 ? "OK" : "Error",
    json: async () => body,
    text: async () => JSON.stringify(body),
  } as unknown as Response;
}

describe("RealtimeClient & TypecallAdmin realtime integration", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("fetches Ably TokenRequest via POST /api/ably/token and feeds authCallback", async () => {
    const tokenRequest = {
      keyName: "app.key",
      ttl: 3600000,
      timestamp: 1700000000000,
      capability: '{"uc:console:workspace:ws-1:updates":["subscribe"]}',
      clientId: "acct-1",
      nonce: "nonce1234567890123456",
      mac: "base64mac==",
    };

    const fetchMock = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url === "https://account.typecall.dev/api/ably/token") {
          expect(init?.method).toBe("POST");
          expect((init?.headers as Record<string, string>)?.Authorization).toBe(
            "Bearer jwt-123",
          );
          return jsonResponse({ data: tokenRequest });
        }
        throw new Error(`Unexpected URL: ${url}`);
      },
    );

    const { factory, instances } = createMockAblyFactory();
    const admin = new TypecallAdmin({
      environment: "development",
      accessToken: "jwt-123",
      fetch: fetchMock as unknown as typeof fetch,
      realtime: true,
      realtimeDebounceMs: 50,
      realtimeFactory: factory,
    });

    admin.setWorkspaceId("ws-1");

    expect(instances).toHaveLength(1);
    const ably = instances[0]!;
    expect(ably.channelsMap.has(workspaceUpdatesChannelName("ws-1"))).toBe(
      true,
    );

    const callbackResult = await new Promise<{
      error: unknown;
      token: unknown;
    }>((resolve) => {
      ably.options.authCallback!({} as TokenParams, (error, token) => {
        resolve({ error, token });
      });
    });

    expect(callbackResult.error).toBeNull();
    expect(callbackResult.token).toEqual(tokenRequest);
  });

  it("reloads hydrated stores, bumps $version, ignores unloaded stores, and debounces bursts", async () => {
    let usersFetchCount = 0;
    let channelsFetchCount = 0;

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/users")) {
        usersFetchCount += 1;
        return jsonResponse({
          data: [
            {
              id: "u-1",
              first_name: usersFetchCount === 1 ? "Initial" : "Updated",
              last_name: "User",
              email: "u@example.com",
            },
          ],
        });
      }
      if (url.endsWith("/channels")) {
        channelsFetchCount += 1;
        return jsonResponse({ data: [] });
      }
      throw new Error(`Unexpected URL: ${url}`);
    });

    const { factory, instances } = createMockAblyFactory();
    const admin = new TypecallAdmin({
      environment: "development",
      accessToken: "jwt-123",
      fetch: fetchMock as unknown as typeof fetch,
      realtime: true,
      realtimeDebounceMs: 100,
      realtimeFactory: factory,
    });

    admin.setWorkspaceId("ws-1");

    // Hydrate users, leave channels unloaded
    await admin.users.load();
    expect(usersFetchCount).toBe(1);
    expect(admin.users.find("u-1")?.first_name).toBe("Initial");
    const versionBefore = admin.users.version;

    const channel = instances[0]!.channelsMap.get(
      workspaceUpdatesChannelName("ws-1"),
    )!;

    // ChannelsChanged should be ignored because channels store is not loaded
    channel.emit({ name: "ChannelsChanged" });

    // Burst of 4 UsersChanged events should coalesce into 1 reload
    channel.emit({ name: "UsersChanged" });
    await vi.advanceTimersByTimeAsync(40);
    channel.emit({ name: "UsersChanged" });
    await vi.advanceTimersByTimeAsync(40);
    channel.emit({ name: "UsersChanged" });
    await vi.advanceTimersByTimeAsync(40);
    channel.emit({ name: "UsersChanged" });

    // Not yet fired before debounce expires
    expect(usersFetchCount).toBe(1);

    await vi.advanceTimersByTimeAsync(110);

    expect(usersFetchCount).toBe(2);
    expect(channelsFetchCount).toBe(0);
    expect(admin.users.find("u-1")?.first_name).toBe("Updated");
    expect(admin.users.version).toBeGreaterThan(versionBefore);
  });

  it("coalesces events arriving mid-flight into a single follow-up reload", async () => {
    let fetchCount = 0;
    let resolveSecondFetch!: (res: Response) => void;

    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/agents")) {
        fetchCount += 1;
        if (fetchCount === 1) {
          return Promise.resolve(
            jsonResponse({
              data: [{ id: "a-1", name: "V1", role: "Operator" }],
            }),
          );
        }
        if (fetchCount === 2) {
          return new Promise<Response>((resolve) => {
            resolveSecondFetch = resolve;
          });
        }
        return Promise.resolve(
          jsonResponse({ data: [{ id: "a-1", name: "V3", role: "Operator" }] }),
        );
      }
      throw new Error(`Unexpected URL: ${url}`);
    });

    const { factory, instances } = createMockAblyFactory();
    const admin = new TypecallAdmin({
      environment: "development",
      accessToken: "jwt-123",
      fetch: fetchMock as unknown as typeof fetch,
      realtime: true,
      realtimeDebounceMs: 50,
      realtimeFactory: factory,
    });

    admin.setWorkspaceId("ws-1");
    await admin.agents.load();
    expect(fetchCount).toBe(1);

    const channel = instances[0]!.channelsMap.get(
      workspaceUpdatesChannelName("ws-1"),
    )!;

    // Trigger reload #2 (in-flight)
    channel.emit({ name: "AgentsChanged" });
    await vi.advanceTimersByTimeAsync(60);
    expect(fetchCount).toBe(2);

    // Emit two more events while reload #2 is still in flight
    channel.emit({ name: "AgentsChanged" });
    await vi.advanceTimersByTimeAsync(60);
    channel.emit({ name: "AgentsChanged" });
    await vi.advanceTimersByTimeAsync(60);
    expect(fetchCount).toBe(2);

    // Finish reload #2 -> should run exactly one follow-up reload (#3)
    resolveSecondFetch(
      jsonResponse({ data: [{ id: "a-1", name: "V2", role: "Operator" }] }),
    );
    await vi.runAllTimersAsync();

    expect(fetchCount).toBe(3);
    expect(admin.agents.find("a-1")?.name).toBe("V3");
  });

  it("reloads singleton workspace and subscriptions caches when loaded", async () => {
    let wsCalls = 0;
    let subCalls = 0;
    let seatCalls = 0;

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/workspace")) {
        wsCalls += 1;
        return jsonResponse({ data: { id: "ws-1", name: `WS ${wsCalls}` } });
      }
      if (url.endsWith("/subscription")) {
        subCalls += 1;
        return jsonResponse({ data: { id: `sub-${subCalls}` } });
      }
      if (url.endsWith("/subscription/seats")) {
        seatCalls += 1;
        return jsonResponse({ data: { total_seats: seatCalls } });
      }
      throw new Error(`Unexpected URL: ${url}`);
    });

    const { factory, instances } = createMockAblyFactory();
    const admin = new TypecallAdmin({
      environment: "development",
      accessToken: "jwt-123",
      fetch: fetchMock as unknown as typeof fetch,
      realtime: true,
      realtimeDebounceMs: 25,
      realtimeFactory: factory,
    });

    admin.setWorkspaceId("ws-1");
    await admin.workspace.load();
    await admin.subscriptions.load();
    await admin.subscriptions.seats();

    const channel = instances[0]!.channelsMap.get(
      workspaceUpdatesChannelName("ws-1"),
    )!;
    channel.emit({ name: "WorkspaceChanged" });
    channel.emit({ name: "SubscriptionsChanged" });

    await vi.advanceTimersByTimeAsync(50);

    expect(wsCalls).toBe(2);
    expect(subCalls).toBe(2);
    expect(seatCalls).toBe(2);
    expect(admin.workspace.current()?.name).toBe("WS 2");
  });

  it("switches workspace channels cleanly and disconnects on logout", async () => {
    const fetchMock = vi.fn(async () => jsonResponse({}));
    const { factory, instances } = createMockAblyFactory();

    const admin = new TypecallAdmin({
      environment: "development",
      accessToken: "jwt-123",
      fetch: fetchMock as unknown as typeof fetch,
      realtime: true,
      realtimeDebounceMs: 50,
      realtimeFactory: factory,
    });

    admin.setWorkspaceId("ws-1");
    const ably = instances[0]!;
    ably.emitConnectionState("connected");
    expect(admin.realtime.connectionState).toBe("connected");
    expect(admin.realtime.activeWorkspaceId).toBe("ws-1");

    const ch1 = ably.channelsMap.get(workspaceUpdatesChannelName("ws-1"))!;
    expect(ch1.listeners.size).toBe(1);

    // Switch workspace
    admin.setWorkspaceId("ws-2");
    expect(ch1.listeners.size).toBe(0);
    expect(ch1.detached).toBe(true);
    expect(ably.releasedChannels).toContain(
      workspaceUpdatesChannelName("ws-1"),
    );
    expect(admin.realtime.activeWorkspaceId).toBe("ws-2");
    expect(ably.channelsMap.has(workspaceUpdatesChannelName("ws-2"))).toBe(
      true,
    );

    // Logout closes Ably connection
    await admin.logout();
    expect(ably.closed).toBe(true);
    expect(admin.realtime.connectionState).toBe("idle");
    expect(admin.realtime.activeWorkspaceId).toBeNull();
  });

  it("reauthorizes Ably when getAccount() detects workspace membership changes", async () => {
    let call = 0;
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/api/account")) {
        call += 1;
        return jsonResponse({
          data: {
            id: "acct-1",
            first_name: "Ada",
            last_name: "Lovelace",
            email: "ada@example.com",
            workspaces:
              call === 1
                ? [{ id: "ws-1", name: "WS 1", is_active: true }]
                : [
                    { id: "ws-1", name: "WS 1", is_active: true },
                    { id: "ws-2", name: "WS 2", is_active: true },
                  ],
          },
        });
      }
      throw new Error(`Unexpected URL: ${url}`);
    });

    const { factory, instances } = createMockAblyFactory();
    const admin = new TypecallAdmin({
      environment: "development",
      accessToken: "jwt-123",
      fetch: fetchMock as unknown as typeof fetch,
      realtime: true,
      realtimeFactory: factory,
    });

    await admin.getAccount();
    admin.setWorkspaceId("ws-1");
    expect(instances[0]!.authorizeCount).toBe(0);

    await admin.getAccount();
    expect(instances[0]!.authorizeCount).toBe(1);
  });

  it("streams agent test events on account channel with strict workspace_id filtering", async () => {
    const fetchMock = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.endsWith("/api/account")) {
          return jsonResponse({
            data: {
              id: "acct-99",
              first_name: "Ada",
              last_name: "Lovelace",
              email: "ada@example.com",
              workspaces: [
                { id: "ws-1", name: "WS 1", is_active: true },
                { id: "ws-2", name: "WS 2", is_active: true },
              ],
            },
          });
        }
        if (url.endsWith("/agents/agent-1/ask")) {
          expect(init?.method).toBe("POST");
          expect(JSON.parse(String(init?.body))).toEqual({
            question: "What are your hours?",
            conversation_id: "conv-1",
            channel_id: "chan-1",
          });
          return jsonResponse(
            { data: { conversation_id: "conv-1", message_id: "msg-1" } },
            202,
          );
        }
        if (url.endsWith("/api/tokens")) {
          return jsonResponse({});
        }
        throw new Error(`Unexpected URL: ${url}`);
      },
    );

    const { factory, instances } = createMockAblyFactory();
    const admin = new TypecallAdmin({
      environment: "development",
      accessToken: "jwt-123",
      fetch: fetchMock as unknown as typeof fetch,
      realtime: true,
      realtimeFactory: factory,
    });

    await admin.getAccount();
    admin.setWorkspaceId("ws-1");

    const ably = instances[0]!;
    const accountChannel = ably.channelsMap.get(
      accountUpdatesChannelName("acct-99"),
    );
    expect(accountChannel).toBeDefined();
    expect(admin.realtime.activeAccountId).toBe("acct-99");

    const statuses: string[] = [];
    const deltas: string[] = [];
    let completedContent: string | null = null;
    let completedSources: Array<{ id: string; title: string }> = [];

    const sub = admin.realtime.subscribeAgentTest({
      workspaceId: "ws-1",
      conversationId: "conv-1",
      handlers: {
        onStatus: (e) => statuses.push(e.step ?? e.status),
        onDelta: (e) => deltas.push(e.delta),
        onCompleted: (e) => {
          completedContent = e.content;
          completedSources = e.sources;
        },
      },
    });

    const res = await admin.agents.ask("agent-1", {
      question: "What are your hours?",
      conversation_id: "conv-1",
      channel_id: "chan-1",
    });
    expect(res).toEqual({ conversation_id: "conv-1", message_id: "msg-1" });
    sub.setMessageId(res.message_id);

    // Cross-workspace event on same account channel MUST be ignored
    accountChannel!.emit({
      name: "AgentTestDelta",
      data: {
        workspace_id: "ws-2",
        conversation_id: "conv-1",
        message_id: "msg-1",
        agent_id: "agent-1",
        delta: "WRONG WORKSPACE",
        position: 0,
      },
    });

    // Valid stream sequence for ws-1
    accountChannel!.emit({
      name: "AgentTestStatus",
      data: {
        workspace_id: "ws-1",
        conversation_id: "conv-1",
        message_id: "msg-1",
        agent_id: "agent-1",
        status: "started",
        step: "Reviewed channel instructions",
        position: 0,
      },
    });
    accountChannel!.emit({
      name: "AgentTestDelta",
      data: {
        workspace_id: "ws-1",
        conversation_id: "conv-1",
        message_id: "msg-1",
        agent_id: "agent-1",
        delta: "We are open ",
        position: 1,
      },
    });
    accountChannel!.emit({
      name: "AgentTestDelta",
      data: {
        workspace_id: "ws-1",
        conversation_id: "conv-1",
        message_id: "msg-1",
        agent_id: "agent-1",
        delta: "9am-5pm.",
        position: 2,
      },
    });
    accountChannel!.emit({
      name: "AgentTestCompleted",
      data: {
        workspace_id: "ws-1",
        conversation_id: "conv-1",
        message_id: "msg-1",
        agent_id: "agent-1",
        content: "We are open 9am-5pm.",
        steps: ["Reviewed channel instructions", "Checked Store hours"],
        response_style: "Direct",
        sources: [{ id: "ks-1", title: "Store hours" }],
        position: 3,
      },
    });

    expect(statuses).toEqual(["Reviewed channel instructions"]);
    expect(deltas).toEqual(["We are open ", "9am-5pm."]);
    expect(completedContent).toBe("We are open 9am-5pm.");
    expect(completedSources).toEqual([{ id: "ks-1", title: "Store hours" }]);

    // Account channel remains attached on workspace switch, detaches on logout
    admin.setWorkspaceId("ws-2");
    expect(accountChannel!.detached).toBe(false);

    await admin.logout();
    expect(accountChannel!.detached).toBe(true);
    expect(admin.realtime.activeAccountId).toBeNull();
  });

  it("does not auto-connect in API key mode and tracks all 28 update events", () => {
    const { factory, instances } = createMockAblyFactory();
    const admin = new TypecallAdmin({
      apiKey: "tc_server_key",
      realtime: true,
      realtimeFactory: factory,
    });

    admin.setWorkspaceId("ws-1");
    expect(instances).toHaveLength(0);
    expect(CONSOLE_UPDATE_EVENTS).toHaveLength(28);
  });
});
