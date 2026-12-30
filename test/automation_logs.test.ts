import { describe, expect, it, vi } from "vitest";
import { TypecallAdmin } from "../src/client";
import { UpdateAutomationRequestSchema } from "../src/fabric/services/rest/dto/automation";

describe("AutomationsClient.listLogs", () => {
  it("serializes filters, is_test, and pagination for GET /automations/{id}/logs", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          data: [
            {
              id: "0196a1c2-0000-7000-8000-000000000010",
              workspace_id: "ws-1",
              automation_id: "auto-1",
              is_test: true,
              status: "Failed",
              duration_ms: 420,
              actions: [
                {
                  status: "Completed",
                  duration_ms: 142,
                  payload_type: "Http",
                  payload: {
                    status_code: 200,
                    request_body: '{"event":"CallLogCreated"}',
                    response_body: '{"ok":true}',
                  },
                  error: null,
                },
                {
                  status: "Failed",
                  duration_ms: 278,
                  payload_type: "Http",
                  payload: {
                    status_code: 500,
                    request_body: '{"event":"CallLogCreated"}',
                    response_body: '{"error":"fail"}',
                  },
                  error: null,
                },
              ],
              error: null,
              created_at: "2026-12-30T14:20:00.000Z",
            },
          ],
          meta: {
            current_page: 2,
            last_page: 4,
            per_page: 25,
            total: 90,
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    const admin = new TypecallAdmin({
      baseUrl: "https://rest.typecall.dev",
      accessToken: "jwt-token",
      fetch: fetchMock as unknown as typeof fetch,
    });
    admin.setWorkspaceId("ws-1");

    const result = await admin.automations.listLogs("auto-1", {
      status: "Failed",
      is_test: true,
      from: "2026-12-23T00:00:00Z",
      to: "2026-12-30T23:59:59Z",
      page: 2,
      per_page: 25,
    });

    expect(result.meta.total).toBe(90);
    expect(result.data).toHaveLength(1);
    expect(result.data[0].is_test).toBe(true);
    expect(result.data[0].actions).toHaveLength(2);
    expect(result.data[0].actions[0].payload_type).toBe("Http");
    expect(result.data[0].actions[0].payload.status_code).toBe(200);
    expect(result.data[0].actions[1].payload.status_code).toBe(500);

    const calledUrl = new URL(fetchMock.mock.calls[0][0] as string);
    expect(calledUrl.pathname).toBe("/automations/auto-1/logs");
    expect(calledUrl.searchParams.get("status")).toBe("Failed");
    expect(calledUrl.searchParams.get("is_test")).toBe("true");
    expect(calledUrl.searchParams.get("from")).toBe("2026-12-23T00:00:00Z");
    expect(calledUrl.searchParams.get("to")).toBe("2026-12-30T23:59:59Z");
    expect(calledUrl.searchParams.get("page")).toBe("2");
    expect(calledUrl.searchParams.get("per_page")).toBe("25");
  });

  it("strips trigger_event from UpdateAutomationRequestSchema", () => {
    const parsed = UpdateAutomationRequestSchema.parse({
      name: "Renamed",
      trigger_event: "ChannelUpserted",
    });

    expect(parsed).toEqual({ name: "Renamed" });
    expect("trigger_event" in parsed).toBe(false);
  });
});
