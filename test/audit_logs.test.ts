import { describe, expect, it, vi } from "vitest";
import { TypecallAdmin } from "../src/client";

describe("AuditLogsClient", () => {
  it("serializes list filters, pagination, and search params", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          data: [
            {
              id: "0196a1c2-0000-7000-8000-000000000001",
              workspace_id: "0195f001-0000-7000-8000-000000000001",
              category: "Channels",
              actor_type: "WorkspaceUser",
              actor_id: "0195a001-0000-7000-8000-000000000001",
              actor_label: "Sarah Chen (sarah@acme.com)",
              entity_type: "WorkspaceChannel",
              entity_id: "0195c100-0000-7000-8000-000000000001",
              entity_label: "#Sales",
              event_type: "EntityUpdated",
              event: {
                changes: [
                  {
                    field: "name",
                    before: "Sales",
                    after: "Enterprise Sales",
                    redacted: false,
                  },
                ],
              },
              correlation_id: "0196a1c2-0000-7000-8000-000000000099",
              token_id: "0196a1b0-0000-7000-8000-000000000001",
              ip_address: "203.0.113.42",
              user_agent: "Mozilla/5.0",
              created_at: "2026-12-27T14:04:12.345Z",
            },
          ],
          meta: {
            current_page: 2,
            last_page: 5,
            per_page: 25,
            total: 112,
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    const admin = new TypecallAdmin({
      baseUrl: "https://rest.typecall.dev",
      accessToken: "jwt-token",
      fetch: fetchMock,
    });
    admin.setWorkspaceId("0195f001-0000-7000-8000-000000000001");

    const result = await admin.auditLogs.list({
      page: 2,
      per_page: 25,
      sort: "created_at",
      sort_dir: "desc",
      search: "sales",
      categories: ["Channels", "Phones"],
      event_types: ["EntityUpdated"],
      actor_ids: ["0195a001-0000-7000-8000-000000000001"],
      from: "2026-12-01T00:00:00Z",
      to: "2026-12-31T23:59:59Z",
    });

    expect(result.meta.total).toBe(112);
    expect(result.data[0].event_type).toBe("EntityUpdated");

    const [url, init] = fetchMock.mock.calls[0];
    const parsed = new URL(url as string);
    expect(parsed.pathname).toBe("/audit-logs");
    expect(parsed.searchParams.get("page")).toBe("2");
    expect(parsed.searchParams.get("per_page")).toBe("25");
    expect(parsed.searchParams.get("search")).toBe("sales");
    expect(parsed.searchParams.getAll("categories[]")).toEqual([
      "Channels",
      "Phones",
    ]);
    expect(parsed.searchParams.getAll("event_types[]")).toEqual([
      "EntityUpdated",
    ]);
    expect(parsed.searchParams.getAll("actor_ids[]")).toEqual([
      "0195a001-0000-7000-8000-000000000001",
    ]);
    expect((init?.headers as Record<string, string>)["X-Workspace-ID"]).toBe(
      "0195f001-0000-7000-8000-000000000001",
    );
  });

  it("fetches single entry and streams CSV export blob", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: {
              id: "0196a1c2-0000-7000-8000-000000000001",
              workspace_id: "0195f001-0000-7000-8000-000000000001",
              category: "Billing",
              actor_type: "WorkspaceUser",
              actor_id: "0195a001-0000-7000-8000-000000000001",
              actor_label: "Sarah Chen",
              entity_type: "WorkspacePaymentMethod",
              entity_id: null,
              entity_label: "Visa •••• 4242",
              event_type: "EntityCreated",
              event: { changes: [] },
              correlation_id: null,
              token_id: null,
              ip_address: "203.0.113.42",
              user_agent: null,
              created_at: "2026-12-27T14:04:12.345Z",
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      )
      .mockResolvedValueOnce(
        new Response('"Date and time",Category,Event\n', {
          status: 200,
          headers: { "Content-Type": "text/csv; charset=UTF-8" },
        }),
      );

    const admin = new TypecallAdmin({
      baseUrl: "https://rest.typecall.dev",
      accessToken: "jwt-token",
      fetch: fetchMock,
    });
    admin.setWorkspaceId("0195f001-0000-7000-8000-000000000001");

    const log = await admin.auditLogs.get(
      "0196a1c2-0000-7000-8000-000000000001",
    );
    expect(log.entity_id).toBeNull();
    expect(log.entity_label).toBe("Visa •••• 4242");

    const blob = await admin.auditLogs.exportCsv({
      categories: ["Billing"],
      timezone: "Europe/Malta",
    });
    expect(await blob.text()).toContain('"Date and time",Category,Event');

    const [exportUrl] = fetchMock.mock.calls[1];
    const parsedExport = new URL(exportUrl as string);
    expect(parsedExport.pathname).toBe("/audit-logs/export");
    expect(parsedExport.searchParams.get("timezone")).toBe("Europe/Malta");
    expect(parsedExport.searchParams.getAll("categories[]")).toEqual([
      "Billing",
    ]);
  });
});
