import { describe, it, expect, vi } from "vitest";
import { TypecallAdmin } from "../src/client";
import {
  AdminSdkError,
  AuthenticationError,
  NotFoundError,
} from "../src/errors";
import {
  ConflictError,
  isConflictError,
} from "../src/fabric/services/rest/errors";
import { CreateAgentRequestSchema } from "../src/fabric/services/rest/dto/agent";
import { CreateAutomationRequestSchema } from "../src/fabric/services/rest/dto/automation";
import {
  ChannelIncomingCallDistributionSchema,
  CreateChannelRequestSchema,
} from "../src/fabric/services/rest/dto/channel";
import { UpdatePhoneNumberRequestSchema } from "../src/fabric/services/rest/dto/phone_number";
import { UpdateUserRequestSchema } from "../src/fabric/services/rest/dto/user";
import { UpdateWorkspaceRequestSchema } from "../src/fabric/services/rest/dto/workspace";
import {
  CreateChannelAgentRequestSchema,
  UpdateChannelAgentRequestSchema,
} from "../src/fabric/services/rest/dto/channel_agent";
import {
  CreateChannelUserRequestSchema,
  UpdateChannelUserRequestSchema,
} from "../src/fabric/services/rest/dto/channel_user";
import {
  ConnectNotionIntegrationRequestSchema,
  CreateIntegrationRequestSchema,
  ListNotionPagesResponseSchema,
} from "../src/fabric/services/rest/dto/integration";
import {
  CreateIntegrationChannelRequestSchema,
  UpdateIntegrationChannelRequestSchema,
} from "../src/fabric/services/rest/dto/integration_channel";
import { CreateKnowledgeSourceRequestSchema } from "../src/fabric/services/rest/dto/knowledge_source";
import { CreateKnowledgeSourceChannelRequestSchema } from "../src/fabric/services/rest/dto/knowledge_source_channel";
import { ApproveServiceAccountCodeRequestSchema } from "../src/fabric/services/rest/dto/service_account";
import { CreateWallboardRequestSchema } from "../src/fabric/services/rest/dto/wallboard";
import { CreateWallboardChannelRequestSchema } from "../src/fabric/services/rest/dto/wallboard_channel";
import { CreateWebWidgetRequestSchema } from "../src/fabric/services/rest/dto/web_widget";

describe("TypecallAdmin", () => {
  it("throws if apiKey is missing", () => {
    expect(() => new TypecallAdmin({ apiKey: "" })).toThrow(AdminSdkError);
  });

  it("attaches authorization header and parses JSON response", async () => {
    const mockData = { id: "test-123", name: "Org" };
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => mockData,
    });

    const client = new TypecallAdmin({
      apiKey: "tc_test_key",
      fetch: mockFetch as unknown as typeof fetch,
    });

    const res = await client.request("/orgs/me");

    expect(res).toEqual(mockData);
    expect(mockFetch).toHaveBeenCalledOnce();
    const [url, init] = mockFetch.mock.calls[0];
    expect(url).toBe("https://rest.typecall.com/orgs/me");
    expect(init.headers["Authorization"]).toBe("Bearer tc_test_key");
  });

  it("handles 401 AuthenticationError", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      statusText: "Unauthorized",
      json: async () => ({ message: "Invalid API key" }),
    });

    const client = new TypecallAdmin({
      apiKey: "tc_bad_key",
      fetch: mockFetch as unknown as typeof fetch,
    });

    await expect(client.request("/users")).rejects.toThrow(AuthenticationError);
  });

  it("handles 404 NotFoundError", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 404,
      statusText: "Not Found",
      json: async () => ({ message: "Resource not found" }),
    });

    const client = new TypecallAdmin({
      apiKey: "tc_key",
      fetch: mockFetch as unknown as typeof fetch,
    });

    await expect(client.request("/unknown")).rejects.toThrow(NotFoundError);
  });

  it("supports initialization with no options and defaults to production", () => {
    const client = new TypecallAdmin();
    expect(client).toBeDefined();
    expect(client.account).toBeUndefined();
  });

  it("supports accessToken authentication and development environment", async () => {
    const mockData = { ok: true };
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => mockData,
    });

    const client = new TypecallAdmin({
      accessToken: "tc_jwt_token",
      environment: "development",
      fetch: mockFetch as unknown as typeof fetch,
    });

    const res = await client.request("/test");
    expect(res).toEqual(mockData);

    const [url, init] = mockFetch.mock.calls[0];
    expect(url).toBe("https://rest.typecall.dev/test");
    expect(init.headers["Authorization"]).toBe("Bearer tc_jwt_token");
  });

  it("getAccount() succeeds with valid token, caches account and logs it", async () => {
    const mockAccount = {
      id: "acc-1",
      first_name: "Alice",
      last_name: "Smith",
      email: "alice@example.com",
      workspaces: [],
    };
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ data: mockAccount }),
    });

    const client = new TypecallAdmin({
      accessToken: "initial_token",
      fetch: mockFetch as unknown as typeof fetch,
    });

    const account = await client.getAccount();
    expect(account).toEqual(mockAccount);
    expect(client.account).toEqual(mockAccount);

    const [url, init] = mockFetch.mock.calls[0];
    expect(url).toBe("https://account.typecall.com/api/account");
    expect(init.headers["Authorization"]).toBe("Bearer initial_token");
  });

  it("getAccount() refreshes via cookie when no token provided initially", async () => {
    const mockAccount = {
      id: "acc-2",
      first_name: "Bob",
      last_name: "Jones",
      email: "bob@example.com",
      workspaces: [],
    };

    const mockFetch = vi.fn().mockImplementation(async (url: string) => {
      if (url.includes("/api/tokens")) {
        return {
          ok: true,
          status: 200,
          json: async () => ({ data: { access_token: "refreshed_token" } }),
        };
      }
      if (url.includes("/api/account")) {
        return {
          ok: true,
          status: 200,
          json: async () => ({ data: mockAccount }),
        };
      }
      throw new Error(`Unexpected URL: ${url}`);
    });

    const client = new TypecallAdmin({
      fetch: mockFetch as unknown as typeof fetch,
    });

    const account = await client.getAccount();
    expect(account).toEqual(mockAccount);
    expect(client.account).toEqual(mockAccount);
    expect(client.getAccessToken()).toBe("refreshed_token");
  });

  it("getAccount() refreshes via cookie when initial token is expired (401)", async () => {
    const mockAccount = {
      id: "acc-3",
      first_name: "Carol",
      last_name: "White",
      email: "carol@example.com",
      workspaces: [],
    };

    let accountCallCount = 0;
    const mockFetch = vi.fn().mockImplementation(async (url: string) => {
      if (url.includes("/api/account")) {
        accountCallCount++;
        if (accountCallCount === 1) {
          return {
            ok: false,
            status: 401,
            statusText: "Unauthorized",
            text: async () => "Token expired",
          };
        }
        return {
          ok: true,
          status: 200,
          json: async () => ({ data: mockAccount }),
        };
      }
      if (url.includes("/api/tokens")) {
        return {
          ok: true,
          status: 200,
          json: async () => ({ data: { access_token: "new_token" } }),
        };
      }
      throw new Error(`Unexpected URL: ${url}`);
    });

    const client = new TypecallAdmin({
      accessToken: "expired_token",
      fetch: mockFetch as unknown as typeof fetch,
    });

    const account = await client.getAccount();
    expect(account).toEqual(mockAccount);
    expect(client.getAccessToken()).toBe("new_token");
  });

  it("getAccount() throws AuthenticationError when refresh fails", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      statusText: "Unauthorized",
      text: async () => "No session",
    });

    const client = new TypecallAdmin({
      fetch: mockFetch as unknown as typeof fetch,
    });

    await expect(client.getAccount()).rejects.toThrow(AuthenticationError);
  });

  it("logout() revokes token and clears session state", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({}),
    });

    const client = new TypecallAdmin({
      accessToken: "token_to_revoke",
      fetch: mockFetch as unknown as typeof fetch,
    });

    await client.logout();
    const [url, init] = mockFetch.mock.calls[0];
    expect(url).toBe("https://account.typecall.com/api/tokens");
    expect(init.method).toBe("DELETE");
    expect(client.getAccessToken()).toBeUndefined();
    expect(client.account).toBeUndefined();
  });

  it("attaches workspace ID and authorization to workspace resource calls", async () => {
    const mockUsers = [{ id: "usr-1", first_name: "John", last_name: "Doe" }];
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ data: mockUsers }),
    });

    const client = new TypecallAdmin({
      accessToken: "user_jwt",
      fetch: mockFetch as unknown as typeof fetch,
    });
    client.setWorkspaceId("ws_123");

    const users = await client.users.listAll();
    expect(users).toEqual(mockUsers);

    const [url, init] = mockFetch.mock.calls[0];
    expect(url).toBe("https://rest.typecall.com/users");
    expect(init.headers["Authorization"]).toBe("Bearer user_jwt");
    expect(init.headers["X-Workspace-ID"]).toBe("ws_123");
  });

  it("automatically refreshes token on 401 during workspace resource calls", async () => {
    const mockUsers = [{ id: "usr-2", first_name: "Jane", last_name: "Doe" }];
    let userCallCount = 0;

    const mockFetch = vi
      .fn()
      .mockImplementation(async (url: string, init?: RequestInit) => {
        if (url.includes("/api/tokens")) {
          return {
            ok: true,
            status: 200,
            json: async () => ({ data: { access_token: "refreshed_jwt" } }),
          };
        }
        if (url.includes("/users")) {
          userCallCount++;
          const auth = (init?.headers as Record<string, string>)?.[
            "Authorization"
          ];
          if (userCallCount === 1) {
            expect(auth).toBe("Bearer stale_jwt");
            return {
              ok: false,
              status: 401,
              statusText: "Unauthorized",
              text: async () => "Token expired",
            };
          }
          expect(auth).toBe("Bearer refreshed_jwt");
          return {
            ok: true,
            status: 200,
            json: async () => ({ data: mockUsers }),
          };
        }
        throw new Error(`Unexpected URL: ${url}`);
      });

    const client = new TypecallAdmin({
      accessToken: "stale_jwt",
      fetch: mockFetch as unknown as typeof fetch,
    });
    client.setWorkspaceId("ws_123");

    const users = await client.users.listAll();
    expect(users).toEqual(mockUsers);
    expect(userCallCount).toBe(2);
    expect(client.getAccessToken()).toBe("refreshed_jwt");
  });

  it("caches users and supports instant synchronous lookups and prefix search", async () => {
    const mockUsers = [
      {
        id: "usr-1",
        first_name: "Alice",
        last_name: "Smith",
        email: "alice@typecall.com",
        extension: "101",
      },
      {
        id: "usr-2",
        first_name: "Bob",
        last_name: "Jones",
        email: "bob@typecall.com",
        extension: "102",
      },
      {
        id: "usr-3",
        first_name: "Charlie",
        last_name: "Brown",
        email: "charlie@typecall.com",
        extension: "201",
      },
    ];
    let fetchCount = 0;

    const mockFetch = vi.fn().mockImplementation(async (url: string) => {
      if (url.includes("/users")) {
        fetchCount++;
        return {
          ok: true,
          status: 200,
          json: async () => ({ data: mockUsers }),
        };
      }
      throw new Error(`Unexpected URL: ${url}`);
    });

    const client = new TypecallAdmin({
      accessToken: "test_jwt",
      fetch: mockFetch as unknown as typeof fetch,
    });
    client.setWorkspaceId("ws_1");

    expect(client.users.all()).toEqual([]);
    expect(client.users.find("usr-1")).toBeUndefined();
    expect(client.users.loaded).toBe(false);

    // Initial load: hits server
    const loaded = await client.users.listAll();
    expect(loaded).toEqual(mockUsers);
    expect(fetchCount).toBe(1);
    expect(client.users.loaded).toBe(true);

    // Subsequent listAll() without force: served from in-memory cache
    const cachedAll = await client.users.listAll();
    expect(cachedAll).toEqual(mockUsers);
    expect(fetchCount).toBe(1);

    // Synchronous lookups
    expect(client.users.all()).toEqual(mockUsers);
    expect(client.users.find("usr-1")).toEqual(mockUsers[0]);
    expect(client.users.getMany("usr-1", "usr-3")).toEqual([
      mockUsers[0],
      mockUsers[2],
    ]);

    // Prefix search on name
    expect(client.users.search("ali")).toEqual([mockUsers[0]]);
    // Prefix search on email
    expect(client.users.search("bob@")).toEqual([mockUsers[1]]);
    // Prefix search on extension
    expect(client.users.search("201")).toEqual([mockUsers[2]]);
    // Empty search returns all
    expect(client.users.search("")).toEqual(mockUsers);

    // Switching workspace clears the cache
    client.setWorkspaceId("ws_2");
    expect(client.users.loaded).toBe(false);
    expect(client.users.all()).toEqual([]);
    expect(client.users.find("usr-1")).toBeUndefined();
  });

  it("caches channels, filters public channels, and supports instant lookups and search", async () => {
    const mockChannels = [
      {
        id: "ch-1",
        name: "General",
        is_private: false,
      },
      {
        id: "ch-2",
        name: "Private Support",
        is_private: true,
      },
      {
        id: "ch-3",
        name: "Sales",
        is_private: false,
      },
    ];
    let fetchCount = 0;

    const mockFetch = vi.fn().mockImplementation(async (url: string) => {
      if (url.includes("/channels")) {
        fetchCount++;
        return {
          ok: true,
          status: 200,
          json: async () => ({ data: mockChannels }),
        };
      }
      throw new Error(`Unexpected URL: ${url}`);
    });

    const client = new TypecallAdmin({
      accessToken: "test_jwt",
      fetch: mockFetch as unknown as typeof fetch,
    });
    client.setWorkspaceId("ws_1");

    expect(client.channels.all()).toEqual([]);
    expect(client.channels.find("ch-1")).toBeUndefined();
    expect(client.channels.loaded).toBe(false);

    // Initial load: hits server
    const loaded = await client.channels.listAll();
    expect(loaded).toEqual(mockChannels);
    expect(fetchCount).toBe(1);
    expect(client.channels.loaded).toBe(true);

    // Cached lookups
    expect(client.channels.all()).toEqual(mockChannels);
    expect(client.channels.publicChannels()).toEqual([
      mockChannels[0],
      mockChannels[2],
    ]);
    expect(client.channels.find("ch-1")).toEqual(mockChannels[0]);

    // Prefix search on channel name
    expect(client.channels.search("gen")).toEqual([mockChannels[0]]);
    expect(client.channels.search("sal")).toEqual([mockChannels[2]]);
  });

  it("caches business hours and supports instant lookups and search", async () => {
    const mockBusinessHours = [
      {
        id: "bh-1",
        name: "Standard Office Hours",
        timezone: "Europe/London",
        is_scoped_by_period: false,
        schedule: {},
        holidays: [],
        exceptions: [],
      },
      {
        id: "bh-2",
        name: "Weekend Support",
        timezone: "America/New_York",
        is_scoped_by_period: true,
        schedule: {},
        holidays: [],
        exceptions: [],
      },
    ];
    let fetchCount = 0;

    const mockFetch = vi.fn().mockImplementation(async (url: string) => {
      if (url.includes("/business-hours")) {
        fetchCount++;
        return {
          ok: true,
          status: 200,
          json: async () => ({ data: mockBusinessHours }),
        };
      }
      throw new Error(`Unexpected URL: ${url}`);
    });

    const client = new TypecallAdmin({
      accessToken: "test_jwt",
      fetch: mockFetch as unknown as typeof fetch,
    });
    client.setWorkspaceId("ws_1");

    expect(client.businessHours.all()).toEqual([]);
    expect(client.businessHours.find("bh-1")).toBeUndefined();
    expect(client.businessHours.loaded).toBe(false);

    // Initial load: hits server
    const loaded = await client.businessHours.listAll();
    expect(loaded).toEqual(mockBusinessHours);
    expect(fetchCount).toBe(1);
    expect(client.businessHours.loaded).toBe(true);

    // Cached lookups
    expect(client.businessHours.all()).toEqual(mockBusinessHours);
    expect(client.businessHours.find("bh-1")).toEqual(mockBusinessHours[0]);
    expect(client.businessHours.getMany("bh-1", "bh-2")).toEqual(
      mockBusinessHours,
    );

    // Prefix search on name / timezone
    expect(client.businessHours.search("standard")).toEqual([
      mockBusinessHours[0],
    ]);
    expect(client.businessHours.search("york")).toEqual([mockBusinessHours[1]]);
    expect(client.businessHours.search("")).toEqual(mockBusinessHours);
  });

  it("caches phone numbers and supports instant lookups and search", async () => {
    const mockPhoneNumbers = [
      {
        id: "pn-1",
        workspace_id: "ws_1",
        name: "Main Line",
        country: "MT",
        range_start: "+35621000000",
        range_end: "+35621000000",
        capabilities: ["Voice"],
        sip_trunk_id: "trunk_1",
        range_exclusions: [],
        incoming_call_flow_graph: {},
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
      },
      {
        id: "pn-2",
        workspace_id: "ws_1",
        name: "Support Range",
        country: "UK",
        range_start: "+44207000000",
        range_end: "+44207000099",
        capabilities: ["Voice", "Sms"],
        sip_trunk_id: "trunk_1",
        range_exclusions: [],
        incoming_call_flow_graph: {},
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
      },
    ];
    let fetchCount = 0;

    const mockFetch = vi.fn().mockImplementation(async (url: string) => {
      if (url.includes("/phone-numbers")) {
        fetchCount++;
        return {
          ok: true,
          status: 200,
          json: async () => ({ data: mockPhoneNumbers }),
        };
      }
      throw new Error(`Unexpected URL: ${url}`);
    });

    const client = new TypecallAdmin({
      accessToken: "test_jwt",
      fetch: mockFetch as unknown as typeof fetch,
    });
    client.setWorkspaceId("ws_1");

    expect(client.phoneNumbers.all()).toEqual([]);
    expect(client.phoneNumbers.find("pn-1")).toBeUndefined();
    expect(client.phoneNumbers.loaded).toBe(false);

    // Initial load: hits server
    const loaded = await client.phoneNumbers.listAll();
    expect(loaded).toEqual(mockPhoneNumbers);
    expect(fetchCount).toBe(1);
    expect(client.phoneNumbers.loaded).toBe(true);

    // Cached lookups
    expect(client.phoneNumbers.all()).toEqual(mockPhoneNumbers);
    expect(client.phoneNumbers.find("pn-1")).toEqual(mockPhoneNumbers[0]);
    expect(client.phoneNumbers.getMany("pn-1", "pn-2")).toEqual(
      mockPhoneNumbers,
    );

    // Prefix search on name / range / country
    expect(client.phoneNumbers.search("main")).toEqual([mockPhoneNumbers[0]]);
    expect(client.phoneNumbers.search("35621000000")).toEqual([
      mockPhoneNumbers[0],
    ]);
    expect(client.phoneNumbers.search("uk")).toEqual([mockPhoneNumbers[1]]);
    expect(client.phoneNumbers.search("")).toEqual(mockPhoneNumbers);
  });

  it("caches phones and supports instant lookups and search", async () => {
    const mockPhones = [
      {
        id: "ph-1",
        workspace_id: "ws_1",
        name: "Reception Desk",
        model: "SnomD140",
        serial_number: "SN123456",
        mac_address: "00:04:13:aa:bb:cc",
        location: "MT",
        lines: [],
        is_cloud_managed: true,
        sbc_primary: "sbc1.example.com",
        sbc_secondary: "sbc2.example.com",
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
      },
      {
        id: "ph-2",
        workspace_id: "ws_1",
        name: "Conference Room",
        model: "YealinkSipT48u",
        serial_number: "SN789012",
        mac_address: "00:15:65:dd:ee:ff",
        location: "UK",
        lines: [],
        is_cloud_managed: false,
        sbc_primary: "sbc1.example.com",
        sbc_secondary: "sbc2.example.com",
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
      },
    ];
    let fetchCount = 0;

    const mockFetch = vi.fn().mockImplementation(async (url: string) => {
      if (url.includes("/phones")) {
        fetchCount++;
        return {
          ok: true,
          status: 200,
          json: async () => ({ data: mockPhones }),
        };
      }
      throw new Error(`Unexpected URL: ${url}`);
    });

    const client = new TypecallAdmin({
      accessToken: "test_jwt",
      fetch: mockFetch as unknown as typeof fetch,
    });
    client.setWorkspaceId("ws_1");

    expect(client.phones.all()).toEqual([]);
    expect(client.phones.find("ph-1")).toBeUndefined();
    expect(client.phones.loaded).toBe(false);

    // Initial load: hits server
    const loaded = await client.phones.listAll();
    expect(loaded).toEqual(mockPhones);
    expect(fetchCount).toBe(1);
    expect(client.phones.loaded).toBe(true);

    // Cached lookups
    expect(client.phones.all()).toEqual(mockPhones);
    expect(client.phones.find("ph-1")).toEqual(mockPhones[0]);
    expect(client.phones.getMany("ph-1", "ph-2")).toEqual(mockPhones);

    // Prefix search on name / model / serial / mac / location
    expect(client.phones.search("reception")).toEqual([mockPhones[0]]);
    expect(client.phones.search("snomd140")).toEqual([mockPhones[0]]);
    expect(client.phones.search("000413aabbcc")).toEqual([mockPhones[0]]);
    expect(client.phones.search("conference")).toEqual([mockPhones[1]]);
    expect(client.phones.search("uk")).toEqual([mockPhones[1]]);
    expect(client.phones.search("")).toEqual(mockPhones);
  });

  it("caches tags and supports instant lookups and search", async () => {
    const mockTags = [
      {
        id: "tag-1",
        workspace_id: "ws_1",
        name: "Support VIP",
        color: "#3B82F6",
        scopes: ["Flow"],
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
      },
      {
        id: "tag-2",
        workspace_id: "ws_1",
        name: "Sales Inbound",
        color: "#10B981",
        scopes: ["CallScreen", "Contact"],
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
      },
    ];
    let fetchCount = 0;

    const mockFetch = vi.fn().mockImplementation(async (url: string) => {
      if (url.includes("/tags")) {
        fetchCount++;
        return {
          ok: true,
          status: 200,
          json: async () => ({ data: mockTags }),
        };
      }
      throw new Error(`Unexpected URL: ${url}`);
    });

    const client = new TypecallAdmin({
      accessToken: "test_jwt",
      fetch: mockFetch as unknown as typeof fetch,
    });
    client.setWorkspaceId("ws_1");

    expect(client.tags.all()).toEqual([]);
    expect(client.tags.find("tag-1")).toBeUndefined();
    expect(client.tags.loaded).toBe(false);

    const loaded = await client.tags.listAll();
    expect(loaded).toEqual(mockTags);
    expect(fetchCount).toBe(1);
    expect(client.tags.loaded).toBe(true);

    expect(client.tags.all()).toEqual(mockTags);
    expect(client.tags.find("tag-1")).toEqual(mockTags[0]);
    expect(client.tags.search("vip")).toEqual([mockTags[0]]);
    expect(client.tags.search("sales")).toEqual([mockTags[1]]);
  });

  it("caches domains and supports instant lookups and search", async () => {
    const mockDomains = [
      {
        id: "dom-1",
        workspace_id: "ws_1",
        domain: "example.com",
        verified_at: "2026-01-01T00:00:00Z",
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
      },
      {
        id: "dom-2",
        workspace_id: "ws_1",
        domain: "acme.org",
        verified_at: null,
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
      },
    ];
    let fetchCount = 0;

    const mockFetch = vi.fn().mockImplementation(async (url: string) => {
      if (url.includes("/domains")) {
        fetchCount++;
        return {
          ok: true,
          status: 200,
          json: async () => ({ data: mockDomains }),
        };
      }
      throw new Error(`Unexpected URL: ${url}`);
    });

    const client = new TypecallAdmin({
      accessToken: "test_jwt",
      fetch: mockFetch as unknown as typeof fetch,
    });
    client.setWorkspaceId("ws_1");

    expect(client.domains.all()).toEqual([]);
    expect(client.domains.loaded).toBe(false);

    const loaded = await client.domains.listAll();
    expect(loaded).toEqual(mockDomains);
    expect(fetchCount).toBe(1);
    expect(client.domains.loaded).toBe(true);

    expect(client.domains.find("dom-1")).toEqual(mockDomains[0]);
    expect(client.domains.search("example")).toEqual([mockDomains[0]]);
    expect(client.domains.search("acme")).toEqual([mockDomains[1]]);
  });

  it("caches channel numbers and supports instant lookups and search", async () => {
    const mockChannelNumbers = [
      {
        id: "cn-1",
        workspace_id: "ws_1",
        phone_number_id: "pn-1",
        channel_id: "ch-1",
        cid: "+35621000000",
        name: "Main Line",
        country: "MT",
        label: "Office",
        user_id: null,
        priority: 1,
        is_exclusive: false,
        capabilities: ["Voice"],
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
      },
    ];
    let fetchCount = 0;

    const mockFetch = vi.fn().mockImplementation(async (url: string) => {
      if (url.includes("/channel-numbers")) {
        fetchCount++;
        return {
          ok: true,
          status: 200,
          json: async () => ({ data: mockChannelNumbers }),
        };
      }
      throw new Error(`Unexpected URL: ${url}`);
    });

    const client = new TypecallAdmin({
      accessToken: "test_jwt",
      fetch: mockFetch as unknown as typeof fetch,
    });
    client.setWorkspaceId("ws_1");

    expect(client.channelNumbers.all()).toEqual([]);
    expect(client.channelNumbers.loaded).toBe(false);

    const loaded = await client.channelNumbers.listAll();
    expect(loaded).toEqual(mockChannelNumbers);
    expect(fetchCount).toBe(1);
    expect(client.channelNumbers.loaded).toBe(true);

    expect(client.channelNumbers.find("cn-1")).toEqual(mockChannelNumbers[0]);
    expect(client.channelNumbers.search("35621000000")).toEqual([
      mockChannelNumbers[0],
    ]);
  });

  it("caches invoices and supports instant lookups, search, and download", async () => {
    const mockInvoices = [
      {
        id: "inv-1",
        number: "INV-2026-001",
        issue_date: "2026-01-01",
        due_date: "2026-01-15",
        currency: "EUR",
        total: "150.00",
        balance: "0.00",
        status: "Paid",
      },
      {
        id: "inv-2",
        number: "INV-2026-002",
        issue_date: "2026-02-01",
        due_date: "2026-02-15",
        currency: "EUR",
        total: "200.00",
        balance: "200.00",
        status: "Unpaid",
      },
    ];
    let fetchCount = 0;

    const mockFetch = vi.fn().mockImplementation(async (url: string) => {
      if (url.includes("/invoices/inv-1/download")) {
        return {
          ok: true,
          status: 200,
          blob: async () => new Blob(["pdf-content"]),
        };
      }
      if (url.includes("/invoices")) {
        fetchCount++;
        return {
          ok: true,
          status: 200,
          json: async () => ({ data: mockInvoices }),
        };
      }
      throw new Error(`Unexpected URL: ${url}`);
    });

    const client = new TypecallAdmin({
      accessToken: "test_jwt",
      fetch: mockFetch as unknown as typeof fetch,
    });
    client.setWorkspaceId("ws_1");

    expect(client.invoices.all()).toEqual([]);
    expect(client.invoices.loaded).toBe(false);

    const loaded = await client.invoices.load();
    expect(loaded).toEqual(mockInvoices);
    expect(fetchCount).toBe(1);
    expect(client.invoices.loaded).toBe(true);

    expect(client.invoices.find("inv-1")).toEqual(mockInvoices[0]);
    expect(client.invoices.search("002")).toEqual([mockInvoices[1]]);
    expect(client.invoices.search("Paid")).toEqual([mockInvoices[0]]);

    const blob = await client.invoices.download("inv-1");
    expect(blob).toBeInstanceOf(Blob);
  });

  it("caches payment methods and supports creation, primary card updates and deletion", async () => {
    const mockCards = [
      {
        id: "pm-1",
        workspace_id: "ws_1",
        is_primary: true,
        instrument_type: "Card" as const,
        instrument: {
          brand: "Visa" as const,
          last_four: "4242",
          expiry_month: 12,
          expiry_year: 2028,
        },
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
      },
      {
        id: "pm-2",
        workspace_id: "ws_1",
        is_primary: false,
        instrument_type: "Card" as const,
        instrument: {
          brand: "Mastercard" as const,
          last_four: "1234",
          expiry_month: 6,
          expiry_year: 2027,
        },
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
      },
    ];

    const mockFetch = vi
      .fn()
      .mockImplementation(async (url: string, init?: RequestInit) => {
        if (
          url.includes("/payment-methods/pm-2/set-as-primary") &&
          init?.method === "POST"
        ) {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              data: { ...mockCards[1], is_primary: true },
            }),
          };
        }
        if (url.endsWith("/payment-methods") && init?.method === "POST") {
          const body = JSON.parse(init.body as string);
          expect(body.provider_type).toBe("stripe");
          expect(body.provider_id).toBe("pm_test_123");
          return {
            ok: true,
            status: 201,
            json: async () => ({
              data: {
                id: "pm-3",
                workspace_id: "ws_1",
                is_primary: false,
                instrument_type: "Card",
                instrument: {
                  brand: "Visa",
                  last_four: "5555",
                  expiry_month: 8,
                  expiry_year: 2029,
                },
                created_at: "2026-01-01T00:00:00Z",
                updated_at: "2026-01-01T00:00:00Z",
              },
            }),
          };
        }
        if (
          url.includes("/payment-methods/pm-1") &&
          init?.method === "DELETE"
        ) {
          return {
            ok: true,
            status: 204,
          };
        }
        if (url.includes("/payment-methods")) {
          return {
            ok: true,
            status: 200,
            json: async () => ({ data: [...mockCards] }),
          };
        }
        throw new Error(`Unexpected URL: ${url}`);
      });

    const client = new TypecallAdmin({
      accessToken: "test_jwt",
      fetch: mockFetch as unknown as typeof fetch,
    });
    client.setWorkspaceId("ws_1");

    await client.paymentMethods.load();
    expect(client.paymentMethods.all()).toHaveLength(2);

    const created = await client.paymentMethods.create({
      provider_type: "stripe",
      provider_id: "pm_test_123",
    });
    expect(created.id).toBe("pm-3");
    expect(client.paymentMethods.find("pm-3")).toBeDefined();
    expect(client.paymentMethods.all()).toHaveLength(3);
    expect(client.paymentMethods.search("1234")).toEqual([mockCards[1]]);

    await client.paymentMethods.setAsPrimary("pm-2");
    expect(client.paymentMethods.find("pm-1")?.is_primary).toBe(false);
    expect(client.paymentMethods.find("pm-2")?.is_primary).toBe(true);

    await client.paymentMethods.delete("pm-1");
    expect(client.paymentMethods.find("pm-1")).toBeUndefined();
    expect(client.paymentMethods.all()).toHaveLength(2);
  });

  it("caches subscription and workspace profile", async () => {
    const mockSub = {
      id: "sub-1",
      number: "SUB-100",
      status: "Active",
      interval: 1,
      interval_unit: "Month",
      trial_days_remaining: 0,
      currency: "EUR",
      plan: { code: "pro", seats: 5 },
      addons: [],
      taxes: [],
      total: "99.00",
    };

    const mockProfile = {
      id: "ws-1",
      name: "Acme Corp",
      status: "active",
      currency: "EUR",
    };

    let subFetches = 0;
    let wsFetches = 0;

    const mockFetch = vi
      .fn()
      .mockImplementation(async (url: string, init?: RequestInit) => {
        if (url.includes("/subscription")) {
          subFetches++;
          return {
            ok: true,
            status: 200,
            json: async () => ({ data: mockSub }),
          };
        }
        if (url.includes("/workspace") && init?.method === "POST") {
          const body = JSON.parse(init.body as string);
          return {
            ok: true,
            status: 201,
            json: async () => ({
              data: {
                ...mockProfile,
                id: "ws-new",
                name: body.name || "Created Corp",
              },
            }),
          };
        }
        if (url.includes("/workspace") && init?.method === "POST") {
          const body = JSON.parse(init.body as string);
          expect(body.plan).toBe("EssentialMonthly");
          expect(body.seats).toBe(5);
          return {
            ok: true,
            status: 201,
            json: async () => ({
              data: {
                ...mockProfile,
                id: "ws-new",
                name: body.name || "Created Corp",
                plan: body.plan,
                seats: body.seats,
              },
            }),
          };
        }
        if (url.includes("/workspace") && init?.method === "PATCH") {
          const body = JSON.parse(init.body as string);
          return {
            ok: true,
            status: 200,
            json: async () => ({ data: { ...mockProfile, ...body } }),
          };
        }
        if (url.includes("/workspace")) {
          wsFetches++;
          return {
            ok: true,
            status: 200,
            json: async () => ({ data: mockProfile }),
          };
        }
        throw new Error(`Unexpected URL: ${url}`);
      });

    const client = new TypecallAdmin({
      accessToken: "test_jwt",
      fetch: mockFetch as unknown as typeof fetch,
    });
    client.setWorkspaceId("ws_1");

    const sub = await client.subscriptions.load();
    expect(sub).toEqual(mockSub);
    expect(client.subscriptions.current()).toEqual(mockSub);
    // Cached call should not fetch again
    await client.subscriptions.get();
    expect(subFetches).toBe(1);

    const ws = await client.workspace.load();
    expect(ws).toEqual(mockProfile);
    expect(client.workspace.current()).toEqual(mockProfile);
    // Cached call should not fetch again
    await client.workspace.get();
    expect(wsFetches).toBe(1);

    const updated = await client.workspace.update({ name: "Acme Worldwide" });
    expect(updated.name).toBe("Acme Worldwide");
    expect(client.workspace.current()?.name).toBe("Acme Worldwide");

    const created = await client.workspace.create({
      name: "Created Corp",
      provider_type: "stripe",
      provider_id: "pm_123",
      plan: "EssentialMonthly",
      seats: 5,
    });
    expect(created.name).toBe("Created Corp");
    expect(client.workspace.current()?.name).toBe("Created Corp");
  });

  it("caches voices and supports search, voiceAgents filtering, and synthesis", async () => {
    const mockVoices = [
      {
        id: "v-1",
        name: "Ava",
        language_code: "EnUs",
        gender: "Female",
        scope: "VoiceAgent",
      },
      {
        id: "v-2",
        name: "Brian",
        language_code: "EnGb",
        gender: "Male",
        scope: "Tts",
      },
    ];

    const mockFetch = vi
      .fn()
      .mockImplementation(async (url: string, init?: RequestInit) => {
        if (
          url.includes("/voices/v-1/tts/synthesize") &&
          init?.method === "POST"
        ) {
          return {
            ok: true,
            status: 200,
            blob: async () => new Blob(["audio-bytes"]),
          };
        }
        if (url.includes("/voices")) {
          return {
            ok: true,
            status: 200,
            json: async () => ({ data: mockVoices }),
          };
        }
        throw new Error(`Unexpected URL: ${url}`);
      });

    const client = new TypecallAdmin({
      accessToken: "test_jwt",
      fetch: mockFetch as unknown as typeof fetch,
    });
    client.setWorkspaceId("ws_1");

    await client.voices.load();
    expect(client.voices.all()).toHaveLength(2);
    expect(client.voices.find("v-1")).toEqual(mockVoices[0]);
    expect(client.voices.search("Ava")).toEqual([mockVoices[0]]);
    expect(client.voices.voiceAgents()).toEqual([mockVoices[0]]);

    const blob = await client.voices.synthesize("v-1", "<speak>Hello</speak>");
    expect(blob).toBeInstanceOf(Blob);
  });

  it("caches prompts and supports search, creation, update, and deletion", async () => {
    const mockPrompts = [
      {
        id: "pr-1",
        entity_id: "phone-1",
        name: "Welcome Prompt",
        scope: "call-flow",
        default_track_id: "tr-1",
        tracks: {
          en: {
            id: "tr-1",
            category: "tts",
            duration_ms: 1200,
            path: "/path/to/audio.wav",
          },
        },
      },
    ];

    const mockFetch = vi
      .fn()
      .mockImplementation(async (url: string, init?: RequestInit) => {
        if (url.includes("/prompts/pr-1") && init?.method === "PATCH") {
          const body = JSON.parse(init.body as string);
          return {
            ok: true,
            status: 200,
            json: async () => ({ data: { ...mockPrompts[0], ...body } }),
          };
        }
        if (url.includes("/prompts/pr-1") && init?.method === "DELETE") {
          return {
            ok: true,
            status: 204,
          };
        }
        if (url.includes("/prompts") && init?.method === "POST") {
          const body = JSON.parse(init.body as string);
          return {
            ok: true,
            status: 200,
            json: async () => ({ data: { id: "pr-2", ...body } }),
          };
        }
        if (url.includes("/prompts")) {
          return {
            ok: true,
            status: 200,
            json: async () => ({ data: [...mockPrompts] }),
          };
        }
        throw new Error(`Unexpected URL: ${url}`);
      });

    const client = new TypecallAdmin({
      accessToken: "test_jwt",
      fetch: mockFetch as unknown as typeof fetch,
    });
    client.setWorkspaceId("ws_1");

    await client.prompts.load();
    expect(client.prompts.all()).toHaveLength(1);
    expect(client.prompts.search("Welcome")).toEqual([mockPrompts[0]]);

    const created = await client.prompts.create({
      name: "Voicemail Prompt",
      entity_id: "phone-1",
      tracks: {},
    });
    expect(created.id).toBe("pr-2");
    expect(client.prompts.find("pr-2")).toBeDefined();

    const updated = await client.prompts.update("pr-1", {
      name: "Updated Welcome Prompt",
    });
    expect(updated.name).toBe("Updated Welcome Prompt");
    expect(client.prompts.find("pr-1")?.name).toBe("Updated Welcome Prompt");

    await client.prompts.delete("pr-1");
    expect(client.prompts.find("pr-1")).toBeUndefined();
  });

  it("supports file upload links, S3 direct uploads, and track helpers", async () => {
    const s3Url = "https://s3.amazonaws.com/typecall-bucket/upload-test.wav";
    let s3Uploaded = false;

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (url: any, init?: RequestInit) => {
        if (String(url) === s3Url && init?.method === "PUT") {
          s3Uploaded = true;
          return {
            ok: true,
            status: 200,
          } as Response;
        }
        return {
          ok: false,
          status: 404,
          statusText: "Not Found",
        } as Response;
      });

    const mockFetch = vi.fn().mockImplementation(async (url: string) => {
      if (url.includes("/files/link/upload")) {
        expect(url).toContain("category=Track");
        expect(url).toContain("entity_type=WorkspacePrompt");
        return {
          ok: true,
          status: 200,
          json: async () => ({
            data: { url: s3Url, path: "tracks/upload-test.wav" },
          }),
        };
      }
      if (url.includes("/files/link/download")) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            data: { url: "https://cdn.typecall.com/tracks/download-test.wav" },
          }),
        };
      }
      throw new Error(`Unexpected URL: ${url}`);
    });

    const client = new TypecallAdmin({
      accessToken: "test_jwt",
      fetch: mockFetch as unknown as typeof fetch,
    });
    client.setWorkspaceId("ws_1");

    const dl = await client.files.getDownloadLink("tracks/download-test.wav");
    expect(dl.url).toBe("https://cdn.typecall.com/tracks/download-test.wav");

    const trackFile = new File(["audio-content"], "test.wav", {
      type: "audio/wav",
    });
    const trackResult = await client.files.uploadTrack(trackFile, "entity-123");
    expect(trackResult.name).toBe("test.wav");
    expect(trackResult.path).toBe("tracks/upload-test.wav");
    expect(s3Uploaded).toBe(true);

    fetchSpy.mockRestore();
  });

  it("supports listing call logs and events with query filters and fallback", async () => {
    const mockLogs = [
      {
        id: "cl-1",
        src_handle: "tel:+1234567890",
        dst_handle: "usr:user_1",
        originated_at: "2026-09-28T12:00:00Z",
        category: "direct",
        status: "answered",
      },
    ];

    const mockEvents = [
      {
        id: "ev-1",
        payload_type: "CallStarted",
        occurred_at: "2026-09-28T12:00:00Z",
        position: 1,
      },
    ];

    const mockFetch = vi.fn().mockImplementation(async (url: string) => {
      if (url.includes("/analytics/calls/cl-1/events")) {
        return {
          ok: true,
          status: 200,
          json: async () => ({ data: mockEvents }),
        };
      }
      if (url.includes("/analytics/calls")) {
        expect(url).toContain("user_id%5B%5D=usr_1");
        return {
          ok: true,
          status: 200,
          json: async () => ({
            data: mockLogs,
            meta: { current_page: 1, last_page: 1, per_page: 15, total: 1 },
          }),
        };
      }
      throw new Error(`Unexpected URL: ${url}`);
    });

    const client = new TypecallAdmin({
      accessToken: "test_jwt",
      fetch: mockFetch as unknown as typeof fetch,
    });
    client.setWorkspaceId("ws_1");

    const res = await client.analytics.listCallLogs({
      user_id: ["usr_1"],
      page: 1,
    });
    expect(res.data).toHaveLength(1);
    expect(res.data[0].id).toBe("cl-1");

    const events = await client.analytics.listCallEvents("cl-1");
    expect(events).toEqual(mockEvents);
  });

  it("caches agents and supports search, active filtering, creation, update, and deletion", async () => {
    const mockAgents = [
      {
        id: "ag-1",
        workspace_id: "ws_1",
        name: "Front Desk",
        description: "Coaches live operators.",
        role: "Supervisor",
        is_active: true,
        icon: "icon:robot",
        language_codes: ["EnUs", "Es"],
        gender: "Female",
        response_style: "Direct",
        instructions: "Greet callers politely.",
        tools: [],
        created_at: "2026-11-27T12:00:00.000Z",
        updated_at: "2026-11-27T12:00:00.000Z",
      },
      {
        id: "ag-2",
        workspace_id: "ws_1",
        name: "Night Analyst",
        description: null,
        role: "Analyst",
        is_active: false,
        icon: null,
        language_codes: ["EnGb"],
        gender: null,
        response_style: "Formal",
        instructions: "Summarize daily call volume.",
        tools: [],
        created_at: "2026-11-27T12:00:00.000Z",
        updated_at: "2026-11-27T12:00:00.000Z",
      },
    ];

    let listFetches = 0;
    const mockFetch = vi
      .fn()
      .mockImplementation(async (url: string, init?: RequestInit) => {
        if (
          url.endsWith("/agents") &&
          (!init?.method || init.method === "GET")
        ) {
          listFetches++;
          return {
            ok: true,
            status: 200,
            json: async () => ({ data: mockAgents }),
          };
        }
        if (url.endsWith("/agents") && init?.method === "POST") {
          const body = JSON.parse(init.body as string);
          return {
            ok: true,
            status: 201,
            json: async () => ({
              data: {
                id: "ag-3",
                workspace_id: "ws_1",
                is_active: true,
                language_codes: [],
                gender: null,
                tools: [],
                created_at: "2026-11-27T12:00:00.000Z",
                updated_at: "2026-11-27T12:00:00.000Z",
                ...body,
              },
            }),
          };
        }
        if (url.endsWith("/agents/ag-3") && init?.method === "PATCH") {
          const body = JSON.parse(init.body as string);
          return {
            ok: true,
            status: 200,
            json: async () => ({
              data: {
                id: "ag-3",
                workspace_id: "ws_1",
                name: "Support Operator",
                role: "Operator",
                is_active: true,
                language_codes: ["EnUs"],
                gender: "Male",
                instructions: "Handle support tickets.",
                tools: [],
                created_at: "2026-11-27T12:00:00.000Z",
                updated_at: "2026-11-27T12:05:00.000Z",
                ...body,
              },
            }),
          };
        }
        if (url.endsWith("/agents/ag-3") && init?.method === "DELETE") {
          return { ok: true, status: 204 };
        }
        throw new Error(`Unexpected URL: ${url}`);
      });

    const client = new TypecallAdmin({
      accessToken: "test_jwt",
      fetch: mockFetch as unknown as typeof fetch,
    });
    client.setWorkspaceId("ws_1");

    await client.agents.load();
    await client.agents.listAll();
    expect(listFetches).toBe(1);
    expect(client.agents.all()).toHaveLength(2);
    expect(client.agents.find("ag-1")).toEqual(mockAgents[0]);
    expect(client.agents.active()).toEqual([mockAgents[0]]);
    expect(client.agents.search("Supervisor")).toEqual([mockAgents[0]]);

    const createPayload = CreateAgentRequestSchema.parse({
      name: "Support Operator",
      description: "Handles incoming support calls.",
      role: "Operator",
      icon: "emoji:🤖",
      response_style: "Warm",
      language_codes: ["EnUs"],
      gender: "Male",
      instructions: "Handle support tickets.",
    });
    const created = await client.agents.create(createPayload);
    expect(created.id).toBe("ag-3");
    expect(client.agents.find("ag-3")).toEqual(created);

    const updated = await client.agents.update("ag-3", {
      instructions: "Escalate billing issues.",
      gender: null,
    });
    expect(updated.instructions).toBe("Escalate billing issues.");
    expect(updated.gender).toBeNull();

    await client.agents.delete("ag-3");
    expect(client.agents.find("ag-3")).toBeUndefined();
  });

  it("supports agents.suggestInstructions and domains.verify", async () => {
    const mockFetch = vi
      .fn()
      .mockImplementation(async (url: string, init?: RequestInit) => {
        if (
          url.endsWith("/agents/ag-1/instructions/suggest") &&
          init?.method === "POST"
        ) {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              data: {
                suggested_instructions:
                  "Greet callers warmly and ask for their email.",
              },
            }),
          };
        }
        if (url.endsWith("/domains/dom-1/verify") && init?.method === "POST") {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              data: {
                id: "dom-1",
                workspace_id: "ws_1",
                domain: "northstar.io",
                verified_at: "2026-12-27T12:00:00.000Z",
                created_at: "2026-12-27T10:00:00.000Z",
                updated_at: "2026-12-27T12:00:00.000Z",
              },
            }),
          };
        }
        throw new Error(`Unexpected URL: ${url}`);
      });

    const client = new TypecallAdmin({
      accessToken: "test_jwt",
      fetch: mockFetch as unknown as typeof fetch,
    });
    client.setWorkspaceId("ws_1");

    const suggestion = await client.agents.suggestInstructions("ag-1", {
      current_instructions: "be polite and ask email",
    });
    expect(suggestion.suggested_instructions).toBe(
      "Greet callers warmly and ask for their email.",
    );

    const verified = await client.domains.verify("dom-1");
    expect(verified.verified_at).toBe("2026-12-27T12:00:00.000Z");
    expect(client.domains.find("dom-1")?.verified_at).toBe(
      "2026-12-27T12:00:00.000Z",
    );
  });

  it("supports creating channels without legacy nested user or agent arrays", async () => {
    const payload = CreateChannelRequestSchema.parse({
      name: "Support",
    });

    const mockFetch = vi
      .fn()
      .mockImplementation(async (url: string, init?: RequestInit) => {
        if (url.endsWith("/channels") && init?.method === "POST") {
          const body = JSON.parse(init.body as string);
          expect(body).toEqual({ name: "Support" });
          return {
            ok: true,
            status: 201,
            json: async () => ({
              data: {
                id: "ch-1",
                workspace_id: "ws_1",
                name: body.name,
                is_private: false,
                record_incoming: "Off",
                record_outgoing: "Off",
                incoming_call_distribution: [],
                outgoing_call_mappings: [],
                users: [],
                agents: [],
                numbers: [],
                created_at: "2026-11-27T12:00:00.000Z",
                updated_at: "2026-11-27T12:00:00.000Z",
              },
            }),
          };
        }
        throw new Error(`Unexpected URL: ${url}`);
      });

    const client = new TypecallAdmin({
      accessToken: "test_jwt",
      fetch: mockFetch as unknown as typeof fetch,
    });
    client.setWorkspaceId("ws_1");

    const created = await client.channels.create(payload);
    expect(created.id).toBe("ch-1");
    expect(created.name).toBe("Support");
  });

  it("caches automations and supports search, active filtering, creation, update, and deletion", async () => {
    const mockAutomations = [
      {
        id: "auto-1",
        workspace_id: "ws_1",
        name: "Channel Webhook",
        description: "Notify CRM on channel upsert",
        is_active: true,
        trigger_event: "ChannelUpserted",
        filter_groups: [
          {
            match: "All",
            filters: [
              {
                filter_type: "ContainsText",
                filter: { field: "name", value: "Support" },
              },
            ],
          },
        ],
        actions: [
          {
            action_type: "Http",
            action: {
              url: "https://example.com/hook",
              method: "Post",
              headers: { "X-Api-Key": "secret" },
            },
          },
        ],
        created_at: "2026-11-27T10:00:00.000Z",
        updated_at: "2026-11-27T10:00:00.000Z",
        deleted_at: null,
      },
      {
        id: "auto-2",
        workspace_id: "ws_1",
        name: "Disabled Automation",
        description: null,
        is_active: false,
        trigger_event: "CallLogCreated",
        filter_groups: [],
        actions: [
          {
            action_type: "Freshdesk",
            action: { integration_id: "int-1" },
          },
        ],
        created_at: "2026-11-27T11:00:00.000Z",
        updated_at: "2026-11-27T11:00:00.000Z",
        deleted_at: null,
      },
    ];

    let listFetches = 0;
    const mockFetch = vi
      .fn()
      .mockImplementation(async (url: string, init?: RequestInit) => {
        if (
          url.endsWith("/automations") &&
          (!init?.method || init.method === "GET")
        ) {
          listFetches++;
          return {
            ok: true,
            status: 200,
            json: async () => ({ data: mockAutomations }),
          };
        }
        if (url.endsWith("/automations") && init?.method === "POST") {
          const body = JSON.parse(init.body as string);
          return {
            ok: true,
            status: 201,
            json: async () => ({
              data: {
                id: "auto-3",
                workspace_id: "ws_1",
                is_active: true,
                description: null,
                filter_groups: [],
                ...body,
                created_at: "2026-11-27T12:00:00.000Z",
                updated_at: "2026-11-27T12:00:00.000Z",
                deleted_at: null,
              },
            }),
          };
        }
        if (url.endsWith("/automations/auto-3") && init?.method === "PATCH") {
          const body = JSON.parse(init.body as string);
          return {
            ok: true,
            status: 200,
            json: async () => ({
              data: {
                id: "auto-3",
                workspace_id: "ws_1",
                name: "Updated Webhook",
                description: null,
                is_active: false,
                trigger_event: "ChannelUpserted",
                filter_groups: [],
                actions: [
                  {
                    action_type: "Http",
                    action: {
                      url: "https://example.com/v2",
                      method: "Post",
                      headers: {},
                    },
                  },
                ],
                ...body,
                created_at: "2026-11-27T12:00:00.000Z",
                updated_at: "2026-11-27T12:05:00.000Z",
                deleted_at: null,
              },
            }),
          };
        }
        if (url.endsWith("/automations/auto-3") && init?.method === "DELETE") {
          return { ok: true, status: 204 };
        }
        throw new Error(`Unexpected request: ${init?.method ?? "GET"} ${url}`);
      });

    const client = new TypecallAdmin({
      accessToken: "test_jwt",
      fetch: mockFetch as unknown as typeof fetch,
    });
    client.setWorkspaceId("ws_1");

    await client.automations.listAll();
    await client.automations.listAll();
    expect(listFetches).toBe(1);
    expect(client.automations.all()).toHaveLength(2);
    expect(client.automations.find("auto-1")).toEqual(mockAutomations[0]);
    expect(client.automations.active()).toEqual([mockAutomations[0]]);
    expect(client.automations.search("Webhook")).toEqual([mockAutomations[0]]);

    const createPayload = CreateAutomationRequestSchema.parse({
      name: "New Webhook",
      trigger_event: "ChannelUpserted",
      actions: [
        {
          action_type: "Http",
          action: {
            url: "https://example.com/v2",
            method: "Post",
          },
        },
      ],
    });
    const created = await client.automations.create(createPayload);
    expect(created.id).toBe("auto-3");
    expect(client.automations.find("auto-3")).toEqual(created);

    const updated = await client.automations.update("auto-3", {
      name: "Updated Webhook",
      is_active: false,
    });
    expect(updated.name).toBe("Updated Webhook");
    expect(updated.is_active).toBe(false);

    await client.automations.delete("auto-3");
    expect(client.automations.find("auto-3")).toBeUndefined();
  });

  it("caches integrations and supports WhatsApp and Notion CRUD with settings_type", async () => {
    const mockIntegrations = [
      {
        id: "int-1",
        workspace_id: "ws_1",
        platform: "WhatsApp",
        first_contact_at: "2026-11-27T10:00:00.000Z",
        is_active: true,
        settings_type: "WhatsApp",
        settings: {
          waba_id: "waba-123",
          access_token: "token-abc",
          verify_token: "verify-xyz",
        },
        created_at: "2026-11-27T10:00:00.000Z",
        updated_at: "2026-11-27T10:00:00.000Z",
      },
    ];

    let listFetches = 0;
    const mockFetch = vi
      .fn()
      .mockImplementation(async (url: string, init?: RequestInit) => {
        if (
          url.endsWith("/integrations") &&
          (!init?.method || init.method === "GET")
        ) {
          listFetches++;
          return {
            ok: true,
            status: 200,
            json: async () => ({ data: mockIntegrations }),
          };
        }
        if (url.endsWith("/integrations") && init?.method === "POST") {
          const body = JSON.parse(init.body as string);
          return {
            ok: true,
            status: 201,
            json: async () => ({
              data: {
                id: body.platform === "Notion" ? "int-3" : "int-2",
                workspace_id: "ws_1",
                first_contact_at: null,
                is_active: true,
                settings_type: body.platform,
                channels: [],
                ...body,
                created_at: "2026-11-27T12:00:00.000Z",
                updated_at: "2026-11-27T12:00:00.000Z",
              },
            }),
          };
        }
        if (url.endsWith("/integrations/int-2") && init?.method === "PATCH") {
          const body = JSON.parse(init.body as string);
          return {
            ok: true,
            status: 200,
            json: async () => ({
              data: {
                id: "int-2",
                workspace_id: "ws_1",
                platform: "WhatsApp",
                first_contact_at: null,
                is_active: false,
                settings_type: "WhatsApp",
                settings: {
                  waba_id: "waba-999",
                  access_token: "token-new",
                  verify_token: "verify-999",
                },
                channels: [{ id: "ch-2", role: "Viewer" }],
                ...body,
                created_at: "2026-11-27T12:00:00.000Z",
                updated_at: "2026-11-27T12:05:00.000Z",
              },
            }),
          };
        }
        if (url.endsWith("/integrations/int-2") && init?.method === "DELETE") {
          return { ok: true, status: 204 };
        }
        throw new Error(`Unexpected request: ${init?.method ?? "GET"} ${url}`);
      });

    const client = new TypecallAdmin({
      accessToken: "test_jwt",
      fetch: mockFetch as unknown as typeof fetch,
    });
    client.setWorkspaceId("ws_1");

    await client.integrations.listAll();
    await client.integrations.listAll();
    expect(listFetches).toBe(1);
    expect(client.integrations.all()).toHaveLength(1);
    expect(client.integrations.active()).toEqual([mockIntegrations[0]]);
    expect(client.integrations.search("WhatsApp")).toEqual([
      mockIntegrations[0],
    ]);

    const createPayload = CreateIntegrationRequestSchema.parse({
      platform: "WhatsApp",
      settings: {
        waba_id: "waba-999",
        access_token: "token-999",
        verify_token: "verify-999",
      },
    });
    const created = await client.integrations.create(createPayload);
    expect(created.id).toBe("int-2");
    expect(created.settings_type).toBe("WhatsApp");
    expect(client.integrations.find("int-2")).toEqual(created);

    const notionPayload = CreateIntegrationRequestSchema.parse({
      platform: "Notion",
      settings: {
        workspace_id: "notion-ws-1",
        workspace_name: "Acme Docs",
        bot_id: "bot-123",
        access_token: "secret_notion",
      },
    });
    const createdNotion = await client.integrations.create(notionPayload);
    expect(createdNotion.id).toBe("int-3");
    expect(createdNotion.settings_type).toBe("Notion");

    const updated = await client.integrations.update("int-2", {
      is_active: false,
    });
    expect(updated.is_active).toBe(false);

    await client.integrations.delete("int-2");
    expect(client.integrations.find("int-2")).toBeUndefined();

    // Switching workspace clears both caches
    client.setWorkspaceId("ws_2");
    expect(client.integrations.all()).toHaveLength(0);
  });

  it("connects Notion via OAuth code exchange and lists accessible Notion pages", async () => {
    const notionIntegration = {
      id: "int-notion-1",
      workspace_id: "ws_1",
      first_contact_at: null,
      is_active: true,
      platform: "Notion" as const,
      settings_type: "Notion" as const,
      settings: {
        workspace_id: "notion-ws-1",
        workspace_name: "Acme Docs",
        access_token: "secret_notion",
        refresh_token: null,
        bot_id: "bot-123",
      },
      created_at: "2026-12-27T10:00:00.000Z",
      updated_at: "2026-12-27T10:00:00.000Z",
    };

    const mockPagesResponse = {
      workspace_name: "Acme Docs",
      pages: [
        {
          external_page_id: "11111111-1111-1111-1111-111111111111",
          title: "Company Handbook",
          page_path: "",
          already_linked: false,
        },
        {
          external_page_id: "22222222-2222-2222-2222-222222222222",
          title: "Refund Policy",
          page_path: "Company Handbook",
          already_linked: true,
        },
      ],
    };

    const mockFetch = vi
      .fn()
      .mockImplementation(async (url: string, init?: RequestInit) => {
        const method = init?.method ?? "GET";
        if (method === "POST" && url.endsWith("/integrations/notion/connect")) {
          const body = JSON.parse(String(init?.body ?? "{}"));
          expect(body).toEqual({
            code: "oauth-code-123",
            redirect_uri: "http://localhost:5173/integrations/notion/callback",
          });
          return {
            ok: true,
            status: 201,
            json: async () => ({ data: notionIntegration }),
          };
        }
        if (
          method === "GET" &&
          url.endsWith("/integrations/notion/int-notion-1/pages")
        ) {
          return {
            ok: true,
            status: 200,
            json: async () => ({ data: mockPagesResponse }),
          };
        }
        if (
          method === "GET" &&
          url.endsWith("/integrations/notion/int-notion-1/pages?search=Refund")
        ) {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              data: {
                workspace_name: "Acme Docs",
                pages: [mockPagesResponse.pages[1]],
              },
            }),
          };
        }
        return { ok: false, status: 404, json: async () => ({}) };
      });

    const client = new TypecallAdmin({
      apiKey: "tc_key",
      fetch: mockFetch as unknown as typeof fetch,
    });
    client.setWorkspaceId("ws_1");

    const connectPayload = ConnectNotionIntegrationRequestSchema.parse({
      code: "oauth-code-123",
      redirect_uri: "http://localhost:5173/integrations/notion/callback",
    });

    const connected = await client.integrations.connectNotion(connectPayload);
    expect(connected.id).toBe("int-notion-1");
    expect(connected.platform).toBe("Notion");
    expect(client.integrations.find("int-notion-1")).toEqual(connected);

    const allPages = ListNotionPagesResponseSchema.parse(
      await client.integrations.listNotionPages("int-notion-1"),
    );
    expect(allPages.workspace_name).toBe("Acme Docs");
    expect(allPages.pages).toHaveLength(2);
    expect(allPages.pages[1]?.already_linked).toBe(true);

    const filteredPages = await client.integrations.listNotionPages(
      "int-notion-1",
      { search: "Refund" },
    );
    expect(filteredPages.pages).toHaveLength(1);
    expect(filteredPages.pages[0]?.title).toBe("Refund Policy");
  });

  it("supports knowledge sources CRUD, filtering, website discovery, manual sync, and recursive delete", async () => {
    const parentId = "01919864-118c-7f55-8329-8730b6297311";
    const childId = "01919864-118c-7f55-8329-8730b6297312";
    const websiteId = "01919864-118c-7f55-8329-8730b6297313";
    const channelId = "01919864-118c-7f55-8329-8730b6297314";

    const mockSources = [
      {
        id: parentId,
        workspace_id: "ws_1",
        parent_id: null,
        position: 0,
        name: "Getting Started",
        status: "Published",
        audience: "CustomerAnswers",
        sync_method: "Manual",
        last_synced_at: null,
        content_type: "Article",
        content: { document: { blocks: [] } },
        created_at: "2026-12-22T10:00:00.000Z",
        updated_at: "2026-12-22T10:00:00.000Z",
        deleted_at: null,
      },
      {
        id: childId,
        workspace_id: "ws_1",
        parent_id: parentId,
        position: 1,
        name: "Billing FAQ",
        status: "Draft",
        audience: "TeamOnly",
        sync_method: "Manual",
        last_synced_at: null,
        content_type: "Article",
        content: { document: { blocks: [] } },
        created_at: "2026-12-22T10:05:00.000Z",
        updated_at: "2026-12-22T10:05:00.000Z",
        deleted_at: null,
      },
    ];

    const mockFetch = vi
      .fn()
      .mockImplementation(async (url: string, init?: RequestInit) => {
        if (
          url.endsWith("/knowledge-sources") &&
          (!init?.method || init.method === "GET")
        ) {
          return {
            ok: true,
            status: 200,
            json: async () => ({ data: mockSources }),
          };
        }
        if (
          url.includes("/knowledge-sources?") &&
          (!init?.method || init.method === "GET")
        ) {
          expect(url).toContain("search=Billing");
          expect(url).toContain("content_types%5B%5D=Article");
          expect(url).toContain("statuses%5B%5D=Draft");
          expect(url).toContain("parent_id=null");
          return {
            ok: true,
            status: 200,
            json: async () => ({ data: [mockSources[1]] }),
          };
        }
        if (
          url.endsWith("/knowledge-sources/website/discover") &&
          init?.method === "POST"
        ) {
          const body = JSON.parse(init.body as string);
          expect(body.url).toBe("https://docs.example.com");
          return {
            ok: true,
            status: 200,
            json: async () => ({
              data: {
                base_url: "https://docs.example.com",
                pages: [
                  {
                    title: "Docs",
                    path: "/",
                    url: "https://docs.example.com/",
                  },
                ],
              },
            }),
          };
        }
        if (url.endsWith("/knowledge-sources") && init?.method === "POST") {
          const body = JSON.parse(init.body as string);
          return {
            ok: true,
            status: 201,
            json: async () => ({
              data: {
                id: websiteId,
                workspace_id: "ws_1",
                parent_id: null,
                position: 2,
                status: "Published",
                audience: "CustomerAnswers",
                sync_method: "Automatic",
                last_synced_at: null,
                ...body,
                content: { pages: [], ...body.content },
                created_at: "2026-12-22T11:00:00.000Z",
                updated_at: "2026-12-22T11:00:00.000Z",
                deleted_at: null,
              },
            }),
          };
        }
        if (
          url.endsWith(`/knowledge-sources/${websiteId}/sync`) &&
          init?.method === "POST"
        ) {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              data: {
                id: websiteId,
                workspace_id: "ws_1",
                parent_id: null,
                position: 2,
                name: "Public Docs",
                status: "Published",
                audience: "CustomerAnswers",
                sync_method: "Automatic",
                last_synced_at: "2026-12-22T12:00:00.000Z",
                content_type: "Website",
                content: { url: "https://docs.example.com", pages: [] },
                created_at: "2026-12-22T11:00:00.000Z",
                updated_at: "2026-12-22T12:00:00.000Z",
                deleted_at: null,
              },
            }),
          };
        }
        if (
          url.endsWith(`/knowledge-sources/${parentId}`) &&
          init?.method === "DELETE"
        ) {
          return { ok: true, status: 204 };
        }
        if (url.includes("/files/link/upload")) {
          expect(url).toContain("category=KnowledgeDocument");
          expect(url).toContain("entity_type=WorkspaceKnowledgeSource");
          expect(url).toContain("extension=pdf");
          return {
            ok: true,
            status: 200,
            json: async () => ({
              data: {
                url: "https://s3.example.com/upload",
                path: "workspaces/ws_1/kb/abc.pdf",
              },
            }),
          };
        }
        throw new Error(`Unexpected request: ${init?.method ?? "GET"} ${url}`);
      });

    const client = new TypecallAdmin({
      accessToken: "test_jwt",
      fetch: mockFetch as unknown as typeof fetch,
    });
    client.setWorkspaceId("ws_1");

    await client.knowledgeSources.listAll();
    expect(client.knowledgeSources.all()).toHaveLength(2);
    expect(client.knowledgeSources.published()).toHaveLength(1);
    expect(client.knowledgeSources.byContentType("Article")).toHaveLength(2);

    const filtered = await client.knowledgeSources.list({
      search: "Billing",
      content_types: ["Article"],
      statuses: ["Draft"],
      parent_id: null,
    });
    expect(filtered).toHaveLength(1);

    const discovered = await client.knowledgeSources.discoverWebsite({
      url: "https://docs.example.com",
    });
    expect(discovered.base_url).toBe("https://docs.example.com");
    expect(discovered.pages).toHaveLength(1);

    const payload = CreateKnowledgeSourceRequestSchema.parse({
      name: "Public Docs",
      content_type: "Website",
      sync_method: "Automatic",
      content: { url: "https://docs.example.com" },
    });
    const created = await client.knowledgeSources.create(payload);
    expect(created.id).toBe(websiteId);

    const synced = await client.knowledgeSources.syncNow(websiteId);
    expect(synced.last_synced_at).toBe("2026-12-22T12:00:00.000Z");

    // Deleting parent removes both parent and child from cache
    await client.knowledgeSources.delete(parentId);
    expect(client.knowledgeSources.find(parentId)).toBeUndefined();
    expect(client.knowledgeSources.find(childId)).toBeUndefined();

    // KnowledgeDocument upload link preserves exact PascalCase category
    const uploadLink = await client.files.getUploadLink(
      "KnowledgeDocument",
      undefined,
      "pdf",
    );
    expect(uploadLink.path).toBe("workspaces/ws_1/kb/abc.pdf");
  });

  it("supports service accounts listing, pairing code approval, and revocation", async () => {
    const wbId = "01919864-118c-7f55-8329-8730b6297320";
    const sa1 = {
      id: "sa-1",
      workspace_id: "ws_1",
      name: "Lobby TV",
      status: "Active",
      scope_type: "Wallboard",
      scope: {
        wallboard_id: wbId,
        permissions: ["WallboardRead", "AnalyticsRead", "ChannelsRead"],
      },
      approved_by_user_id: "usr-1",
      created_at: "2026-12-22T10:00:00.000Z",
      updated_at: "2026-12-22T10:00:00.000Z",
      deleted_at: null,
    };

    const mockFetch = vi
      .fn()
      .mockImplementation(async (url: string, init?: RequestInit) => {
        if (
          url.endsWith("/service-accounts") &&
          (!init?.method || init.method === "GET")
        ) {
          return { ok: true, status: 200, json: async () => ({ data: [sa1] }) };
        }
        if (
          url.includes("/service-accounts?") &&
          (!init?.method || init.method === "GET")
        ) {
          expect(url).toContain("scope_type=Wallboard");
          expect(url).toContain(`scope_id=${wbId}`);
          return { ok: true, status: 200, json: async () => ({ data: [sa1] }) };
        }
        if (
          url.endsWith("/service-accounts/code/approve") &&
          init?.method === "POST"
        ) {
          const body = JSON.parse(init.body as string);
          expect(body.user_code).toBe("ABCD-1234");
          return {
            ok: true,
            status: 201,
            json: async () => ({
              data: {
                ...sa1,
                id: "sa-2",
                name: body.device_name ?? "Wallboard Display",
              },
            }),
          };
        }
        if (
          url.endsWith("/service-accounts/sa-2") &&
          init?.method === "DELETE"
        ) {
          return { ok: true, status: 204 };
        }
        throw new Error(`Unexpected request: ${init?.method ?? "GET"} ${url}`);
      });

    const client = new TypecallAdmin({
      accessToken: "test_jwt",
      fetch: mockFetch as unknown as typeof fetch,
    });
    client.setWorkspaceId("ws_1");

    await client.serviceAccounts.listAll();
    expect(client.serviceAccounts.active()).toHaveLength(1);

    const filtered = await client.serviceAccounts.list({
      scope_type: "Wallboard",
      scope_id: wbId,
    });
    expect(filtered).toHaveLength(1);

    const approvePayload = ApproveServiceAccountCodeRequestSchema.parse({
      user_code: "ABCD-1234",
      device_name: "Support Floor TV",
    });
    const approved = await client.serviceAccounts.approveCode(approvePayload);
    expect(approved.id).toBe("sa-2");
    expect(client.serviceAccounts.find("sa-2")?.name).toBe("Support Floor TV");

    await client.serviceAccounts.delete("sa-2");
    expect(client.serviceAccounts.find("sa-2")).toBeUndefined();
  });

  it("supports wallboards CRUD with widget layout validation", async () => {
    const channelId = "01919864-118c-7f55-8329-8730b6297330";
    const mockWallboard = {
      id: "wb-1",
      workspace_id: "ws_1",
      name: "Sales Floor",
      timezone: "Europe/Malta",
      theme: "Dark",
      time_range: "Today",
      orientation: "Landscape",
      layout_mode: "Auto",
      widgets: [
        {
          widget_type: "CallMetric",
          widget: {
            id: "w-1",
            layout: { x: 0, y: 0, w: 3, h: 2 },
            metric: "TotalCalls",
          },
        },
      ],
      created_at: "2026-12-22T10:00:00.000Z",
      updated_at: "2026-12-22T10:00:00.000Z",
      deleted_at: null,
    };

    const mockFetch = vi
      .fn()
      .mockImplementation(async (url: string, init?: RequestInit) => {
        if (
          url.endsWith("/wallboards") &&
          (!init?.method || init.method === "GET")
        ) {
          return {
            ok: true,
            status: 200,
            json: async () => ({ data: [mockWallboard] }),
          };
        }
        if (url.endsWith("/wallboards") && init?.method === "POST") {
          const body = JSON.parse(init.body as string);
          return {
            ok: true,
            status: 201,
            json: async () => ({
              data: { ...mockWallboard, id: "wb-2", name: body.name },
            }),
          };
        }
        if (
          url.endsWith("/wallboards/wb-2/snapshot") &&
          (!init?.method || init.method === "GET")
        ) {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              data: {
                wallboard_id: "wb-2",
                generated_at: "2026-12-29T08:30:00+00:00",
                timezone: "UTC",
                widgets: {
                  "w-2": {
                    widget_type: "CallMetric",
                    metric: "TotalCalls",
                    time_range: "ThisWeek",
                    period: {
                      from: "2026-12-28T00:00:00+00:00",
                      to: "2027-01-03T23:59:59+00:00",
                    },
                    value: 337,
                  },
                },
              },
            }),
          };
        }
        if (url.endsWith("/wallboards/wb-2") && init?.method === "PATCH") {
          const body = JSON.parse(init.body as string);
          return {
            ok: true,
            status: 200,
            json: async () => ({
              data: { ...mockWallboard, id: "wb-2", ...body },
            }),
          };
        }
        if (url.endsWith("/wallboards/wb-2") && init?.method === "DELETE") {
          return { ok: true, status: 204 };
        }
        throw new Error(`Unexpected request: ${init?.method ?? "GET"} ${url}`);
      });

    const client = new TypecallAdmin({
      accessToken: "test_jwt",
      fetch: mockFetch as unknown as typeof fetch,
    });
    client.setWorkspaceId("ws_1");

    await client.wallboards.listAll();
    expect(client.wallboards.search("Sales")).toEqual([mockWallboard]);

    const payload = CreateWallboardRequestSchema.parse({
      name: "Support Display",
      timezone: "UTC",
      theme: "Light",
      time_range: "ThisWeek",
      widgets: [
        {
          widget_type: "CallMetric",
          widget: {
            id: "w-2",
            layout: { x: 0, y: 0, w: 6, h: 2 },
            metric: "TotalCalls",
          },
        },
      ],
    });
    const created = await client.wallboards.create(payload);
    expect(created.id).toBe("wb-2");

    const snapshot = await client.wallboards.getSnapshot("wb-2");
    expect(snapshot.wallboard_id).toBe("wb-2");
    expect(snapshot.widgets["w-2"]).toMatchObject({
      widget_type: "CallMetric",
      value: 337,
    });

    const updated = await client.wallboards.update("wb-2", { theme: "System" });
    expect(updated.theme).toBe("System");

    await client.wallboards.delete("wb-2");
    expect(client.wallboards.find("wb-2")).toBeUndefined();
  });

  it("supports web widgets CRUD, filtering, and publish/pause/resume lifecycle", async () => {
    const channelId = "01919864-118c-7f55-8329-8730b6297340";
    const baseWidget = {
      id: "ww-1",
      workspace_id: "ws_1",
      name: "Marketing Site",
      status: "Draft",
      allowed_origins: ["https://acme.com"],
      features: {
        chat: { enabled: true, channel_id: channelId, welcome_message: "Hi!" },
        calling: { enabled: false, phone_number_id: null },
      },
      appearance: {
        accent_color: "#2563EB",
        company_name: "Acme",
        header_title: "Support",
        header_subtitle: "Typically replies fast",
        launcher_label: "Chat with us",
        position: "BottomRight",
      },
      created_at: "2026-12-22T10:00:00.000Z",
      updated_at: "2026-12-22T10:00:00.000Z",
      deleted_at: null,
    };

    const mockFetch = vi
      .fn()
      .mockImplementation(async (url: string, init?: RequestInit) => {
        if (
          url.endsWith("/web-widgets") &&
          (!init?.method || init.method === "GET")
        ) {
          return {
            ok: true,
            status: 200,
            json: async () => ({ data: [baseWidget] }),
          };
        }
        if (
          url.includes("/web-widgets?") &&
          (!init?.method || init.method === "GET")
        ) {
          expect(url).toContain("status=Draft");
          expect(url).toContain("feature=chat");
          return {
            ok: true,
            status: 200,
            json: async () => ({ data: [baseWidget] }),
          };
        }
        if (url.endsWith("/web-widgets") && init?.method === "POST") {
          const body = JSON.parse(init.body as string);
          return {
            ok: true,
            status: 201,
            json: async () => ({
              data: { ...baseWidget, id: "ww-2", name: body.name },
            }),
          };
        }
        if (
          url.endsWith("/web-widgets/ww-2/publish") &&
          init?.method === "POST"
        ) {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              data: { ...baseWidget, id: "ww-2", status: "Live" },
            }),
          };
        }
        if (
          url.endsWith("/web-widgets/ww-2/pause") &&
          init?.method === "POST"
        ) {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              data: { ...baseWidget, id: "ww-2", status: "Paused" },
            }),
          };
        }
        if (
          url.endsWith("/web-widgets/ww-2/resume") &&
          init?.method === "POST"
        ) {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              data: { ...baseWidget, id: "ww-2", status: "Live" },
            }),
          };
        }
        if (url.endsWith("/web-widgets/ww-2") && init?.method === "DELETE") {
          return { ok: true, status: 204 };
        }
        throw new Error(`Unexpected request: ${init?.method ?? "GET"} ${url}`);
      });

    const client = new TypecallAdmin({
      accessToken: "test_jwt",
      fetch: mockFetch as unknown as typeof fetch,
    });
    client.setWorkspaceId("ws_1");

    await client.webWidgets.listAll();
    expect(client.webWidgets.all()).toHaveLength(1);

    const filtered = await client.webWidgets.list({
      status: "Draft",
      feature: "chat",
    });
    expect(filtered).toHaveLength(1);

    const payload = CreateWebWidgetRequestSchema.parse({
      name: "Docs Widget",
      allowed_origins: ["https://docs.acme.com"],
      features: { chat: { enabled: true, channel_id: channelId } },
      appearance: {
        accent_color: "#2563EB",
        company_name: "Acme",
        launcher_label: "Help",
      },
    });
    const created = await client.webWidgets.create(payload);
    expect(created.status).toBe("Draft");

    const published = await client.webWidgets.publish("ww-2");
    expect(published.status).toBe("Live");
    expect(client.webWidgets.live()).toHaveLength(1);

    const paused = await client.webWidgets.pause("ww-2");
    expect(paused.status).toBe("Paused");
    expect(client.webWidgets.live()).toHaveLength(0);

    const resumed = await client.webWidgets.resume("ww-2");
    expect(resumed.status).toBe("Live");

    await client.webWidgets.delete("ww-2");
    expect(client.webWidgets.find("ww-2")).toBeUndefined();
  });

  it("caches channel users and supports CRUD, client-side filtering, and workspace cache reset", async () => {
    const mockChannelUsers = [
      {
        id: "cu-1",
        workspace_id: "ws_1",
        channel_id: "ch-1",
        user_id: "usr-1",
        role: "Manager",
        created_at: "2026-12-26T10:00:00.000Z",
        updated_at: "2026-12-26T10:00:00.000Z",
        deleted_at: null,
      },
      {
        id: "cu-2",
        workspace_id: "ws_1",
        channel_id: "ch-1",
        user_id: "usr-2",
        role: "Member",
        created_at: "2026-12-26T10:00:00.000Z",
        updated_at: "2026-12-26T10:00:00.000Z",
        deleted_at: null,
      },
      {
        id: "cu-3",
        workspace_id: "ws_1",
        channel_id: "ch-2",
        user_id: "usr-1",
        role: "Member",
        created_at: "2026-12-26T10:00:00.000Z",
        updated_at: "2026-12-26T10:00:00.000Z",
        deleted_at: null,
      },
    ];

    let listFetches = 0;
    const mockFetch = vi
      .fn()
      .mockImplementation(async (url: string, init?: RequestInit) => {
        if (
          url.endsWith("/channel-users") &&
          (!init?.method || init.method === "GET")
        ) {
          listFetches++;
          return {
            ok: true,
            status: 200,
            json: async () => ({ data: mockChannelUsers }),
          };
        }
        if (url.endsWith("/channel-users") && init?.method === "POST") {
          const body = JSON.parse(init.body as string);
          return {
            ok: true,
            status: 201,
            json: async () => ({
              data: {
                id: "cu-4",
                workspace_id: "ws_1",
                channel_id: body.channel_id,
                user_id: body.user_id,
                role: body.role ?? "Member",
                created_at: "2026-12-26T11:00:00.000Z",
                updated_at: "2026-12-26T11:00:00.000Z",
                deleted_at: null,
              },
            }),
          };
        }
        if (url.endsWith("/channel-users/cu-4") && init?.method === "PATCH") {
          const body = JSON.parse(init.body as string);
          return {
            ok: true,
            status: 200,
            json: async () => ({
              data: {
                id: "cu-4",
                workspace_id: "ws_1",
                channel_id: "ch-2",
                user_id: "usr-2",
                role: body.role,
                created_at: "2026-12-26T11:00:00.000Z",
                updated_at: "2026-12-26T11:05:00.000Z",
                deleted_at: null,
              },
            }),
          };
        }
        if (url.endsWith("/channel-users/cu-4") && init?.method === "DELETE") {
          return { ok: true, status: 204 };
        }
        throw new Error(`Unexpected request: ${init?.method ?? "GET"} ${url}`);
      });

    const client = new TypecallAdmin({
      accessToken: "test_jwt",
      fetch: mockFetch as unknown as typeof fetch,
    });
    client.setWorkspaceId("ws_1");

    await client.channelUsers.load();
    await client.channelUsers.listAll();
    expect(listFetches).toBe(1);
    expect(client.channelUsers.all()).toHaveLength(3);
    expect(client.channelUsers.forChannel("ch-1")).toHaveLength(2);
    expect(client.channelUsers.forUser("usr-1")).toHaveLength(2);
    expect(client.channelUsers.findByChannelAndUser("ch-1", "usr-1")?.id).toBe(
      "cu-1",
    );

    const createPayload = CreateChannelUserRequestSchema.parse({
      channel_id: "ch-2",
      user_id: "usr-2",
      role: "Member",
    });
    const created = await client.channelUsers.create(createPayload);
    expect(created.id).toBe("cu-4");
    expect(client.channelUsers.forChannel("ch-2")).toHaveLength(2);

    const updatePayload = UpdateChannelUserRequestSchema.parse({
      role: "Manager",
    });
    const updated = await client.channelUsers.update("cu-4", updatePayload);
    expect(updated.role).toBe("Manager");
    expect(client.channelUsers.find("cu-4")?.role).toBe("Manager");

    await client.channelUsers.delete("cu-4");
    expect(client.channelUsers.find("cu-4")).toBeUndefined();

    // Switching workspace clears channelUsers cache
    client.setWorkspaceId("ws_2");
    expect(client.channelUsers.loaded).toBe(false);
    expect(client.channelUsers.all()).toEqual([]);
  });

  it("caches channel agents and supports CRUD, client-side filtering, and workspace cache reset", async () => {
    const mockChannelAgents = [
      {
        id: "ca-1",
        workspace_id: "ws_1",
        channel_id: "ch-1",
        agent_id: "ag-1",
        instructions: "General instructions",
        instructions_voice: "Voice instructions",
        instructions_messages: null,
        settings_voice: { allow_handoff: true },
        settings_messages: {
          is_enabled: false,
          business_hours_id: null,
          handoff_on_customer_request: false,
          handoff_on_low_confidence: false,
        },
        created_at: "2026-12-26T10:00:00.000Z",
        updated_at: "2026-12-26T10:00:00.000Z",
        deleted_at: null,
      },
    ];

    let listFetches = 0;
    const mockFetch = vi
      .fn()
      .mockImplementation(async (url: string, init?: RequestInit) => {
        if (
          url.endsWith("/channel-agents") &&
          (!init?.method || init.method === "GET")
        ) {
          listFetches++;
          return {
            ok: true,
            status: 200,
            json: async () => ({ data: mockChannelAgents }),
          };
        }
        if (url.endsWith("/channel-agents") && init?.method === "POST") {
          const body = JSON.parse(init.body as string);
          return {
            ok: true,
            status: 201,
            json: async () => ({
              data: {
                id: "ca-2",
                workspace_id: "ws_1",
                channel_id: body.channel_id,
                agent_id: body.agent_id,
                instructions: body.instructions ?? null,
                instructions_voice: body.instructions_voice ?? null,
                instructions_messages: body.instructions_messages ?? null,
                settings_voice: {
                  allow_handoff: false,
                  ...body.settings_voice,
                },
                settings_messages: {
                  is_enabled: false,
                  business_hours_id: null,
                  handoff_on_customer_request: false,
                  handoff_on_low_confidence: false,
                  ...body.settings_messages,
                },
                created_at: "2026-12-26T11:00:00.000Z",
                updated_at: "2026-12-26T11:00:00.000Z",
                deleted_at: null,
              },
            }),
          };
        }
        if (url.endsWith("/channel-agents/ca-2") && init?.method === "PATCH") {
          const body = JSON.parse(init.body as string);
          return {
            ok: true,
            status: 200,
            json: async () => ({
              data: {
                id: "ca-2",
                workspace_id: "ws_1",
                channel_id: "ch-2",
                agent_id: "ag-1",
                instructions: body.instructions ?? null,
                instructions_voice: null,
                instructions_messages: null,
                settings_voice: { allow_handoff: true },
                settings_messages: {
                  is_enabled: true,
                  business_hours_id: null,
                  handoff_on_customer_request: true,
                  handoff_on_low_confidence: false,
                  ...body.settings_messages,
                },
                created_at: "2026-12-26T11:00:00.000Z",
                updated_at: "2026-12-26T11:05:00.000Z",
                deleted_at: null,
              },
            }),
          };
        }
        if (url.endsWith("/channel-agents/ca-2") && init?.method === "DELETE") {
          return { ok: true, status: 204 };
        }
        throw new Error(`Unexpected request: ${init?.method ?? "GET"} ${url}`);
      });

    const client = new TypecallAdmin({
      accessToken: "test_jwt",
      fetch: mockFetch as unknown as typeof fetch,
    });
    client.setWorkspaceId("ws_1");

    await client.channelAgents.load();
    await client.channelAgents.listAll();
    expect(listFetches).toBe(1);
    expect(client.channelAgents.forChannel("ch-1")).toHaveLength(1);
    expect(client.channelAgents.forAgent("ag-1")).toHaveLength(1);
    expect(client.channelAgents.findByChannelAndAgent("ch-1", "ag-1")?.id).toBe(
      "ca-1",
    );

    const createPayload = CreateChannelAgentRequestSchema.parse({
      channel_id: "ch-2",
      agent_id: "ag-1",
      instructions: "Initial",
      settings_voice: { allow_handoff: true },
    });
    const created = await client.channelAgents.create(createPayload);
    expect(created.id).toBe("ca-2");
    expect(client.channelAgents.forAgent("ag-1")).toHaveLength(2);

    const updatePayload = UpdateChannelAgentRequestSchema.parse({
      instructions: "Updated",
    });
    const updated = await client.channelAgents.update("ca-2", updatePayload);
    expect(updated.instructions).toBe("Updated");

    await client.channelAgents.delete("ca-2");
    expect(client.channelAgents.find("ca-2")).toBeUndefined();

    client.setWorkspaceId("ws_2");
    expect(client.channelAgents.loaded).toBe(false);
    expect(client.channelAgents.all()).toEqual([]);
  });

  it("caches knowledge source channels and supports create, delete, and client-side filtering", async () => {
    const mockRecords = [
      {
        id: "ksc-1",
        workspace_id: "ws_1",
        knowledge_source_id: "ks-1",
        channel_id: "ch-1",
        created_at: "2026-12-26T10:00:00.000Z",
        updated_at: "2026-12-26T10:00:00.000Z",
        deleted_at: null,
      },
    ];

    const mockFetch = vi
      .fn()
      .mockImplementation(async (url: string, init?: RequestInit) => {
        if (
          url.endsWith("/knowledge-source-channels") &&
          (!init?.method || init.method === "GET")
        ) {
          return {
            ok: true,
            status: 200,
            json: async () => ({ data: mockRecords }),
          };
        }
        if (
          url.endsWith("/knowledge-source-channels") &&
          init?.method === "POST"
        ) {
          const body = JSON.parse(init.body as string);
          return {
            ok: true,
            status: 201,
            json: async () => ({
              data: {
                id: "ksc-2",
                workspace_id: "ws_1",
                knowledge_source_id: body.knowledge_source_id,
                channel_id: body.channel_id,
                created_at: "2026-12-26T11:00:00.000Z",
                updated_at: "2026-12-26T11:00:00.000Z",
                deleted_at: null,
              },
            }),
          };
        }
        if (
          url.endsWith("/knowledge-source-channels/ksc-2") &&
          init?.method === "DELETE"
        ) {
          return { ok: true, status: 204 };
        }
        throw new Error(`Unexpected request: ${init?.method ?? "GET"} ${url}`);
      });

    const client = new TypecallAdmin({
      accessToken: "test_jwt",
      fetch: mockFetch as unknown as typeof fetch,
    });
    client.setWorkspaceId("ws_1");

    await client.knowledgeSourceChannels.load();
    expect(
      client.knowledgeSourceChannels.forKnowledgeSource("ks-1"),
    ).toHaveLength(1);
    expect(client.knowledgeSourceChannels.forChannel("ch-1")).toHaveLength(1);
    expect(
      client.knowledgeSourceChannels.findByKnowledgeSourceAndChannel(
        "ks-1",
        "ch-1",
      )?.id,
    ).toBe("ksc-1");

    const payload = CreateKnowledgeSourceChannelRequestSchema.parse({
      knowledge_source_id: "ks-1",
      channel_id: "ch-2",
    });
    const created = await client.knowledgeSourceChannels.create(payload);
    expect(created.id).toBe("ksc-2");
    expect(
      client.knowledgeSourceChannels.forKnowledgeSource("ks-1"),
    ).toHaveLength(2);

    await client.knowledgeSourceChannels.delete("ksc-2");
    expect(client.knowledgeSourceChannels.find("ksc-2")).toBeUndefined();

    client.setWorkspaceId("ws_2");
    expect(client.knowledgeSourceChannels.all()).toEqual([]);
  });

  it("caches wallboard channels and supports create, delete, and client-side filtering", async () => {
    const mockRecords = [
      {
        id: "wc-1",
        workspace_id: "ws_1",
        wallboard_id: "wb-1",
        channel_id: "ch-1",
        created_at: "2026-12-26T10:00:00.000Z",
        updated_at: "2026-12-26T10:00:00.000Z",
        deleted_at: null,
      },
    ];

    const mockFetch = vi
      .fn()
      .mockImplementation(async (url: string, init?: RequestInit) => {
        if (
          url.endsWith("/wallboard-channels") &&
          (!init?.method || init.method === "GET")
        ) {
          return {
            ok: true,
            status: 200,
            json: async () => ({ data: mockRecords }),
          };
        }
        if (url.endsWith("/wallboard-channels") && init?.method === "POST") {
          const body = JSON.parse(init.body as string);
          return {
            ok: true,
            status: 201,
            json: async () => ({
              data: {
                id: "wc-2",
                workspace_id: "ws_1",
                wallboard_id: body.wallboard_id,
                channel_id: body.channel_id,
                created_at: "2026-12-26T11:00:00.000Z",
                updated_at: "2026-12-26T11:00:00.000Z",
                deleted_at: null,
              },
            }),
          };
        }
        if (
          url.endsWith("/wallboard-channels/wc-2") &&
          init?.method === "DELETE"
        ) {
          return { ok: true, status: 204 };
        }
        throw new Error(`Unexpected request: ${init?.method ?? "GET"} ${url}`);
      });

    const client = new TypecallAdmin({
      accessToken: "test_jwt",
      fetch: mockFetch as unknown as typeof fetch,
    });
    client.setWorkspaceId("ws_1");

    await client.wallboardChannels.load();
    expect(client.wallboardChannels.forWallboard("wb-1")).toHaveLength(1);
    expect(client.wallboardChannels.forChannel("ch-1")).toHaveLength(1);
    expect(
      client.wallboardChannels.findByWallboardAndChannel("wb-1", "ch-1")?.id,
    ).toBe("wc-1");

    const payload = CreateWallboardChannelRequestSchema.parse({
      wallboard_id: "wb-1",
      channel_id: "ch-2",
    });
    const created = await client.wallboardChannels.create(payload);
    expect(created.id).toBe("wc-2");
    expect(client.wallboardChannels.forWallboard("wb-1")).toHaveLength(2);

    await client.wallboardChannels.delete("wc-2");
    expect(client.wallboardChannels.find("wc-2")).toBeUndefined();

    client.setWorkspaceId("ws_2");
    expect(client.wallboardChannels.all()).toEqual([]);
  });

  it("caches integration channels and supports CRUD and client-side filtering", async () => {
    const mockRecords = [
      {
        id: "ic-1",
        workspace_id: "ws_1",
        integration_id: "int-1",
        channel_id: "ch-1",
        role: "Owner",
        created_at: "2026-12-26T10:00:00.000Z",
        updated_at: "2026-12-26T10:00:00.000Z",
        deleted_at: null,
      },
    ];

    const mockFetch = vi
      .fn()
      .mockImplementation(async (url: string, init?: RequestInit) => {
        if (
          url.endsWith("/integration-channels") &&
          (!init?.method || init.method === "GET")
        ) {
          return {
            ok: true,
            status: 200,
            json: async () => ({ data: mockRecords }),
          };
        }
        if (url.endsWith("/integration-channels") && init?.method === "POST") {
          const body = JSON.parse(init.body as string);
          return {
            ok: true,
            status: 201,
            json: async () => ({
              data: {
                id: "ic-2",
                workspace_id: "ws_1",
                integration_id: body.integration_id,
                channel_id: body.channel_id,
                role: body.role,
                created_at: "2026-12-26T11:00:00.000Z",
                updated_at: "2026-12-26T11:00:00.000Z",
                deleted_at: null,
              },
            }),
          };
        }
        if (
          url.endsWith("/integration-channels/ic-2") &&
          init?.method === "PATCH"
        ) {
          const body = JSON.parse(init.body as string);
          return {
            ok: true,
            status: 200,
            json: async () => ({
              data: {
                id: "ic-2",
                workspace_id: "ws_1",
                integration_id: "int-1",
                channel_id: "ch-2",
                role: body.role,
                created_at: "2026-12-26T11:00:00.000Z",
                updated_at: "2026-12-26T11:05:00.000Z",
                deleted_at: null,
              },
            }),
          };
        }
        if (
          url.endsWith("/integration-channels/ic-2") &&
          init?.method === "DELETE"
        ) {
          return { ok: true, status: 204 };
        }
        throw new Error(`Unexpected request: ${init?.method ?? "GET"} ${url}`);
      });

    const client = new TypecallAdmin({
      accessToken: "test_jwt",
      fetch: mockFetch as unknown as typeof fetch,
    });
    client.setWorkspaceId("ws_1");

    await client.integrationChannels.load();
    expect(client.integrationChannels.forIntegration("int-1")).toHaveLength(1);
    expect(client.integrationChannels.forChannel("ch-1")).toHaveLength(1);
    expect(
      client.integrationChannels.findByIntegrationAndChannel("int-1", "ch-1")
        ?.id,
    ).toBe("ic-1");

    const createPayload = CreateIntegrationChannelRequestSchema.parse({
      integration_id: "int-1",
      channel_id: "ch-2",
      role: "Editor",
    });
    const created = await client.integrationChannels.create(createPayload);
    expect(created.id).toBe("ic-2");

    const updatePayload = UpdateIntegrationChannelRequestSchema.parse({
      role: "Viewer",
    });
    const updated = await client.integrationChannels.update(
      "ic-2",
      updatePayload,
    );
    expect(updated.role).toBe("Viewer");

    await client.integrationChannels.delete("ic-2");
    expect(client.integrationChannels.find("ic-2")).toBeUndefined();

    client.setWorkspaceId("ws_2");
    expect(client.integrationChannels.all()).toEqual([]);
  });

  it("parses structured 409 ConflictReason (InUse) into ConflictError", async () => {
    const conflictBody = {
      conflict_type: "InUse",
      conflict: {
        references: [
          {
            entity_type: "WorkspacePhoneNumber",
            entity_id: "pn-1",
          },
        ],
      },
    };

    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 409,
      statusText: "Conflict",
      text: async () => JSON.stringify(conflictBody),
    });

    const client = new TypecallAdmin({
      accessToken: "test_jwt",
      fetch: mockFetch as unknown as typeof fetch,
    });
    client.setWorkspaceId("ws_1");

    let caught: unknown;
    try {
      await client.businessHours.delete("bh-1");
    } catch (err) {
      caught = err;
    }

    expect(caught).toBeInstanceOf(ConflictError);
    expect(isConflictError(caught)).toBe(true);
    expect((caught as ConflictError).status).toBe(409);
    expect((caught as ConflictError).reason).toEqual(conflictBody);
  });

  it("supports AI routing distribution fields, user redirect actions, workspace tax/icon/ownership transfer, and phone number name updates", async () => {
    const distribution = ChannelIncomingCallDistributionSchema.parse({
      strategy: "All",
      user_ids: ["usr-1"],
      ring_duration_ms: 20000,
      reporting_tag_ids: [],
      ordering: [],
      agent_id: "ag-1",
      agent_pickup_delay_ms: 5000,
      agent_pickup_percentage: 50,
    });
    expect(distribution.agent_id).toBe("ag-1");
    expect(distribution.agent_pickup_delay_ms).toBe(5000);
    expect(distribution.agent_pickup_percentage).toBe(50);

    const userUpdate = UpdateUserRequestSchema.parse({
      display_name: "Alice",
      is_active: true,
      redirect_action_type: "ForwardCall",
      redirect_action: {
        play_greeting: false,
        prompt_id: null,
      },
    });
    expect(userUpdate.redirect_action_type).toBe("ForwardCall");

    const wsUpdate = UpdateWorkspaceRequestSchema.parse({
      avatar_path: "workspaces/ws_1/avatars/abc.png",
      avatar_hash: "hash123",
      tax_number: "MT12345678",
      address: {
        line_1: "10 Republic St",
        line_2: "Floor 2",
        city: "Valletta",
        state: "Central",
        zip: "VLT1000",
        country: "Malta",
      },
    });
    expect(wsUpdate.tax_number).toBe("MT12345678");
    expect(wsUpdate.avatar_path).toBe("workspaces/ws_1/avatars/abc.png");

    const phoneUpdate = UpdatePhoneNumberRequestSchema.parse({
      name: "Support Main Line",
    });
    expect(phoneUpdate.name).toBe("Support Main Line");

    const mockFetch = vi
      .fn()
      .mockImplementation(async (url: string, init?: RequestInit) => {
        if (
          url.endsWith("/workspace/transfer-ownership") &&
          init?.method === "POST"
        ) {
          const body = JSON.parse(init.body as string);
          expect(body).toEqual({ user_id: "usr-2" });
          return { ok: true, status: 204 };
        }
        throw new Error(`Unexpected request: ${init?.method ?? "GET"} ${url}`);
      });

    const client = new TypecallAdmin({
      accessToken: "test_jwt",
      fetch: mockFetch as unknown as typeof fetch,
    });
    client.setWorkspaceId("ws_1");

    await client.workspace.transferOwnership("usr-2");
    expect(mockFetch).toHaveBeenCalledOnce();
  });

  it("supports workspace.leave() with SoleOwner 409 conflict and automations.test()", async () => {
    let leaveAttempts = 0;
    const mockFetch = vi
      .fn()
      .mockImplementation(async (url: string, init?: RequestInit) => {
        if (url.endsWith("/workspace/leave") && init?.method === "POST") {
          leaveAttempts++;
          if (leaveAttempts === 1) {
            return {
              ok: false,
              status: 409,
              statusText: "Conflict",
              text: async () =>
                JSON.stringify({
                  conflict_type: "SoleOwner",
                  conflict: {},
                }),
            };
          }
          return { ok: true, status: 204 };
        }
        if (
          url.endsWith("/automations/auto-1/test") &&
          init?.method === "POST"
        ) {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              data: {
                status_code: 200,
                status_text: "OK",
                request: {
                  method: "POST",
                  url: "https://hooks.example.com/test",
                  headers: { "Content-Type": "application/json" },
                  body: { event: "ChannelUpserted", test: true },
                },
                response: {
                  status_code: 200,
                  headers: { "content-type": "application/json" },
                  body: '{"ok":true}',
                },
              },
            }),
          };
        }
        throw new Error(`Unexpected request: ${init?.method ?? "GET"} ${url}`);
      });

    const client = new TypecallAdmin({
      accessToken: "test_jwt",
      fetch: mockFetch as unknown as typeof fetch,
    });
    client.setWorkspaceId("ws_1");

    let soleOwnerErr: unknown;
    try {
      await client.workspace.leave();
    } catch (err) {
      soleOwnerErr = err;
    }
    expect(isConflictError(soleOwnerErr)).toBe(true);
    expect((soleOwnerErr as ConflictError).reason).toEqual({
      conflict_type: "SoleOwner",
      conflict: {},
    });

    await client.workspace.leave();
    expect(leaveAttempts).toBe(2);

    const testResult = await client.automations.test("auto-1");
    expect(testResult.status_code).toBe(200);
    expect(testResult.response.body).toBe('{"ok":true}');
  });
});
