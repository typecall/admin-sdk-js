import { describe, expect, it, vi } from "vitest";
import { TypecallAdmin } from "../src/index";

describe("AccountService & UsersClient profile/preferences", () => {
  it("fetches security summary, uploads avatar via presigned URL, and builds security portal URLs", async () => {
    const fetchMock = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      const url = String(input);

      if (url === "https://account.typecall.dev/api/account/security") {
        expect(init?.method).toBe("GET");
        return new Response(
          JSON.stringify({
            data: {
              has_password: true,
              passkey_count: 2,
              two_step_enabled: true,
              recovery_codes_remaining: 6,
              managed_by: {
                domain: "acme.com",
                workspace_id: "ws-1",
                workspace_name: "Acme",
              },
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }

      if (
        url ===
        "https://account.typecall.dev/api/files/link/upload?category=Avatar&extension=png"
      ) {
        return new Response(
          JSON.stringify({
            data: {
              url: "https://s3.example.com/presigned-put",
              path: "accounts/acc-1/avatars/abc123.png",
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }

      if (url === "https://s3.example.com/presigned-put") {
        expect(init?.method).toBe("PUT");
        return new Response(null, { status: 200 });
      }

      throw new Error(`Unexpected fetch: ${url}`);
    });

    const sdk = new TypecallAdmin({
      environment: "development",
      accessToken: "jwt-1",
      fetch: fetchMock as unknown as typeof fetch,
    });

    const summary = await sdk.accountService.getSecuritySummary();
    expect(summary.passkey_count).toBe(2);
    expect(summary.managed_by?.workspace_name).toBe("Acme");

    const blob = new Blob(["png-bytes"], { type: "image/png" });
    const uploaded = await sdk.accountService.uploadAvatarBlob(blob, "PNG");
    expect(uploaded.path).toBe("accounts/acc-1/avatars/abc123.png");

    expect(
      sdk.accountService.getSecurityPortalUrl("passkeys", "console"),
    ).toBe("https://account.typecall.dev/security/passkeys?return_to=console");
    expect(sdk.accountService.getSecurityPortalUrl()).toBe(
      "https://account.typecall.dev/security",
    );
  });

  it("updates user preferences via PATCH /users/{id} and calls POST /users/me/sync", async () => {
    const fetchMock = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/users/user-1") && init?.method === "PATCH") {
        const body = JSON.parse(String(init.body));
        expect(body.preferences.language).toBe("EnGb");
        expect(body.preferences.notifications.console.workspace.email).toBe(
          true,
        );
        return new Response(
          JSON.stringify({
            data: {
              id: "user-1",
              workspace_id: "ws-1",
              account_id: "acc-1",
              first_name: "Ada",
              last_name: "Lovelace",
              email: "ada@acme.com",
              role: "Owner",
              is_active: true,
              has_paid_seat: true,
              availability: "Available",
              ring_duration_ms: 20000,
              redirect_action: {
                redirect_action_type: "EndCall",
                redirect_action: { play_greeting: false },
              },
              joined_at: "2026-01-01T00:00:00Z",
              created_at: "2026-01-01T00:00:00Z",
              updated_at: "2026-01-01T00:00:00Z",
              preferences: body.preferences,
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }

      if (url.endsWith("/users/me/sync") && init?.method === "POST") {
        return new Response(
          JSON.stringify({
            data: {
              id: "user-1",
              workspace_id: "ws-1",
              account_id: "acc-1",
              first_name: "Ada",
              last_name: "Lovelace",
              email: "ada-new@acme.com",
              role: "Owner",
              is_active: true,
              has_paid_seat: true,
              availability: "Available",
              ring_duration_ms: 20000,
              redirect_action: {
                redirect_action_type: "EndCall",
                redirect_action: { play_greeting: false },
              },
              joined_at: "2026-01-01T00:00:00Z",
              created_at: "2026-01-01T00:00:00Z",
              updated_at: "2026-01-01T00:00:00Z",
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }

      throw new Error(`Unexpected fetch: ${url}`);
    });

    const sdk = new TypecallAdmin({
      environment: "development",
      accessToken: "jwt-1",
      fetch: fetchMock as unknown as typeof fetch,
    });
    sdk.setWorkspaceId("ws-1");

    const updated = await sdk.users.update("user-1", {
      preferences: {
        language: "EnGb",
        date_format: "DayMonthYear",
        notifications: {
          console: {
            workspace: { email: true },
          },
        },
      },
    });
    expect(updated.preferences?.language).toBe("EnGb");

    const synced = await sdk.users.syncMe();
    expect(synced.email).toBe("ada-new@acme.com");
  });
});
