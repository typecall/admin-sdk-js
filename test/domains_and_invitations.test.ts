import { describe, expect, it, vi } from "vitest";
import { TypecallAdmin, expectedDomainTxtRecord } from "../src/index";

function createMockFetch(
  responses: Array<{ status?: number; body?: unknown }>,
) {
  const calls: Array<{ url: string; init?: RequestInit }> = [];
  let idx = 0;

  const mockFetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input.toString();
    calls.push({ url, init });
    const next = responses[idx++] ?? { status: 200, body: { data: {} } };
    const status = next.status ?? 200;
    if (status === 204) {
      return new Response(null, { status: 204 });
    }
    return new Response(JSON.stringify(next.body), {
      status,
      headers: { "Content-Type": "application/json" },
    });
  });

  return { mockFetch, calls };
}

describe("Domains, Invitations, and Managed Users SDK", () => {
  it("supports DomainsClient CRUD, verify, isManagedEmail, and expectedDomainTxtRecord", async () => {
    const domain = {
      id: "dom-1",
      workspace_id: "ws-1",
      domain: "acme.example",
      verification_token: "abc123token",
      verified_at: null,
      allow_external_workspaces: true,
      allow_workspace_creation: true,
      auto_join_verified_domain: false,
      created_at: "2026-12-30T00:00:00.000Z",
      updated_at: "2026-12-30T00:00:00.000Z",
    };
    const verified = { ...domain, verified_at: "2026-12-30T00:01:00.000Z" };

    const { mockFetch, calls } = createMockFetch([
      { status: 201, body: { data: domain } },
      { status: 200, body: { data: verified } },
      { status: 200, body: { data: { ...verified, allow_external_workspaces: false } } },
      { status: 204 },
    ]);

    const sdk = new TypecallAdmin({
      apiKey: "test-key",
      baseUrl: "https://api.test",
      fetch: mockFetch as unknown as typeof fetch,
    });
    sdk.setWorkspaceId("ws-1");

    const created = await sdk.domains.create({
      domain: "acme.example",
      allow_external_workspaces: true,
      allow_workspace_creation: true,
      auto_join_verified_domain: false,
    });
    expect(expectedDomainTxtRecord(created)).toBe(
      "typecall-verification=abc123token",
    );
    expect(sdk.domains.isManagedEmail("alice@acme.example")).toBe(false);

    await sdk.domains.verify("dom-1");
    expect(sdk.domains.isManagedEmail("alice@acme.example")).toBe(true);
    expect(sdk.domains.isManagedEmail("alice@sub.acme.example")).toBe(false);
    expect(sdk.domains.isManagedEmail("bob@gmail.com")).toBe(false);

    const updated = await sdk.domains.update("dom-1", {
      allow_external_workspaces: false,
    });
    expect(updated.allow_external_workspaces).toBe(false);

    await sdk.domains.delete("dom-1");
    expect(sdk.domains.isManagedEmail("alice@acme.example")).toBe(false);
    expect(calls.map((c) => `${c.init?.method ?? "GET"} ${c.url}`)).toEqual([
      "POST https://api.test/domains",
      "POST https://api.test/domains/dom-1/verify",
      "PATCH https://api.test/domains/dom-1",
      "DELETE https://api.test/domains/dom-1",
    ]);
  });

  it("supports InvitationsClient list, create, resend, cancel, and accept", async () => {
    const invitation = {
      id: "inv-1",
      workspace_id: "ws-1",
      workspace_name: "Acme",
      email: "lea@harbour.example",
      first_name: "Lea",
      last_name: "Park",
      role: "Member",
      has_paid_seat: true,
      extension: "1005",
      invited_by_account_id: "acc-1",
      expires_at: "2027-01-06T00:00:00.000Z",
      resent_at: null,
      accepted_at: null,
      created_at: "2026-12-30T00:00:00.000Z",
      updated_at: "2026-12-30T00:00:00.000Z",
    };

    const { mockFetch, calls } = createMockFetch([
      { status: 201, body: { data: invitation } },
      { status: 200, body: { data: [invitation] } },
      { status: 200, body: { data: { ...invitation, resent_at: "2026-12-30T01:00:00.000Z" } } },
      { status: 200, body: { data: { workspace: { id: "ws-1" }, user: { id: "u-1" } } } },
      { status: 204 },
    ]);

    const sdk = new TypecallAdmin({
      apiKey: "test-key",
      baseUrl: "https://api.test",
      fetch: mockFetch as unknown as typeof fetch,
    });
    sdk.setWorkspaceId("ws-1");

    const created = await sdk.invitations.create({
      email: "lea@harbour.example",
      role: "Member",
      has_paid_seat: true,
      extension: "1005",
    });
    expect(created.id).toBe("inv-1");

    const all = await sdk.invitations.listAll(true);
    expect(all).toHaveLength(1);

    const resent = await sdk.invitations.resend("inv-1");
    expect(resent.resent_at).toBeTruthy();

    const accepted = await sdk.invitations.accept("inv-1");
    expect(accepted.user.id).toBe("u-1");

    await sdk.invitations.cancel("inv-1");
    expect(sdk.invitations.all()).toHaveLength(0);

    expect(calls.map((c) => `${c.init?.method ?? "GET"} ${c.url}`)).toEqual([
      "POST https://api.test/invitations",
      "GET https://api.test/invitations",
      "POST https://api.test/invitations/inv-1/resend",
      "POST https://api.test/invitations/inv-1/accept",
      "DELETE https://api.test/invitations/inv-1",
    ]);
  });

  it("supports UsersClient lookup, app access, managed actions, and WorkspaceClient.join", async () => {
    const user = {
      id: "u-1",
      workspace_id: "ws-1",
      account_id: "acc-1",
      first_name: "Alice",
      last_name: "Acme",
      email: "alice@acme.example",
      role: "Member",
      is_active: true,
      has_paid_seat: true,
      availability: "Available",
      ring_duration_ms: 30000,
      joined_at: "2026-12-30T00:00:00.000Z",
      created_at: "2026-12-30T00:00:00.000Z",
      updated_at: "2026-12-30T00:00:00.000Z",
      suspended_at: null,
    };

    const { mockFetch, calls } = createMockFetch([
      {
        status: 200,
        body: {
          data: {
            match_type: "new_user",
            is_managed_domain: true,
            blocked_by_domain_policy: false,
            member_id: null,
            invitation_id: null,
            account: null,
            suggested_extension: "1002",
          },
        },
      },
      { status: 200, body: { data: { ...user, has_paid_seat: false } } },
      { status: 200, body: { data: { ...user, has_paid_seat: true, extension: "1002" } } },
      { status: 204 },
      { status: 204 },
      { status: 204 },
      { status: 200, body: { data: { ...user, suspended_at: "2026-12-30T01:00:00.000Z" } } },
      { status: 200, body: { data: { ...user, suspended_at: null } } },
      { status: 204 },
      { status: 200, body: { data: { joined: false, reason: "no_available_seats" } } },
    ]);

    const sdk = new TypecallAdmin({
      apiKey: "test-key",
      baseUrl: "https://api.test",
      fetch: mockFetch as unknown as typeof fetch,
    });
    sdk.setWorkspaceId("ws-1");

    const lookup = await sdk.users.lookup("alice@acme.example");
    expect(lookup.is_managed_domain).toBe(true);
    expect(lookup.suggested_extension).toBe("1002");

    const removed = await sdk.users.removeAccess("u-1");
    expect(removed.has_paid_seat).toBe(false);

    const restored = await sdk.users.restoreAccess("u-1", { extension: "1002" });
    expect(restored.has_paid_seat).toBe(true);

    await sdk.users.sendPasswordReset("u-1");
    await sdk.users.revokeSessions("u-1");
    await sdk.users.resetMfa("u-1");

    const suspended = await sdk.users.suspend("u-1");
    expect(suspended.suspended_at).toBeTruthy();

    const unsuspended = await sdk.users.unsuspend("u-1");
    expect(unsuspended.suspended_at).toBeNull();

    await sdk.users.deleteManagedAccount("u-1");
    expect(sdk.users.find("u-1")).toBeUndefined();

    const joinRes = await sdk.workspace.join();
    expect(joinRes.joined).toBe(false);

    expect(calls.map((c) => `${c.init?.method ?? "GET"} ${c.url}`)).toEqual([
      "GET https://api.test/users/lookup?email=alice%40acme.example",
      "POST https://api.test/users/u-1/remove-access",
      "POST https://api.test/users/u-1/restore-access",
      "POST https://api.test/users/u-1/password-reset",
      "POST https://api.test/users/u-1/revoke-sessions",
      "POST https://api.test/users/u-1/reset-mfa",
      "POST https://api.test/users/u-1/suspend",
      "POST https://api.test/users/u-1/unsuspend",
      "DELETE https://api.test/users/u-1/account",
      "POST https://api.test/workspace/join",
    ]);
  });
});
