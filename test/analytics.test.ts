import { describe, expect, it, vi } from "vitest";
import { TypecallAdmin } from "../src/client";
import { CreateWallboardRequestSchema } from "../src/fabric/services/rest/dto/wallboard";

describe("AnalyticsClient", () => {
  it("serializes call log filters, sorting, search, find, charges, and CSV export", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: [],
            meta: { current_page: 1, last_page: 1, per_page: 10, total: 0 },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: { id: "call-1", workspace_id: "ws-1" },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: [
              {
                id: "chg-1",
                workspace_id: "ws-1",
                communication_id: "call-1",
                incurred_at: "2026-11-25T10:02:00.000Z",
                category: "IncomingCall",
                amount: "0.06000",
                currency_code: "EUR",
                description: null,
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      )
      .mockResolvedValueOnce(
        new Response('"Call ID","Date and time"\n', {
          status: 200,
          headers: { "Content-Type": "text/csv; charset=UTF-8" },
        }),
      );

    const admin = new TypecallAdmin({
      baseUrl: "https://rest.typecall.dev",
      accessToken: "jwt-token",
      fetch: fetchMock,
    });
    admin.setWorkspaceId("ws-1");

    await admin.analytics.listCallLogs({
      from: "2026-11-23",
      to: "2026-11-30",
      timezone: "Europe/Malta",
      outcome: ["Answered", "Missed"],
      category: ["Incoming"],
      channel_ids: ["ch-1"],
      tag_ids: ["tag-1"],
      has_recording: true,
      q: "Gordon",
      sort_by: "talk_time_ms",
      sort_dir: "desc",
      page: 1,
      per_page: 10,
    });

    const listUrl = new URL(fetchMock.mock.calls[0][0] as string);
    expect(listUrl.pathname).toBe("/analytics/calls");
    expect(listUrl.searchParams.get("timezone")).toBe("Europe/Malta");
    expect(listUrl.searchParams.getAll("outcome[]")).toEqual([
      "Answered",
      "Missed",
    ]);
    expect(listUrl.searchParams.getAll("channel_ids[]")).toEqual(["ch-1"]);
    expect(listUrl.searchParams.getAll("tag_ids[]")).toEqual(["tag-1"]);
    expect(listUrl.searchParams.get("has_recording")).toBe("1");
    expect(listUrl.searchParams.get("q")).toBe("Gordon");
    expect(listUrl.searchParams.get("sort_by")).toBe("talk_time_ms");
    expect(listUrl.searchParams.get("sort_dir")).toBe("desc");

    const call = await admin.analytics.getCallLog("call-1");
    expect(call.id).toBe("call-1");

    const charges = await admin.analytics.listCallCharges("call-1");
    expect(charges).toHaveLength(1);
    expect(charges[0].amount).toBe("0.06000");

    const blob = await admin.analytics.exportCallLogsCsv({
      from: "2026-11-23",
      to: "2026-11-30",
      timezone: "Europe/Malta",
    });
    expect(await blob.text()).toContain('"Call ID"');
    const exportUrl = new URL(fetchMock.mock.calls[3][0] as string);
    expect(exportUrl.pathname).toBe("/analytics/calls/export");
  });

  it("calls summary, activity, channel performance, and charges summary endpoints", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: {
              period: {
                from: "2026-11-23T00:00:00+00:00",
                to: "2026-11-30T23:59:59+00:00",
                timezone: "UTC",
                granularity: "Day",
              },
              previous_period: null,
              totals: {
                total_calls: 10,
                incoming_calls: 7,
                outgoing_calls: 3,
                team_calls: 0,
                answered_calls: 8,
                unanswered_calls: 2,
                incoming_answered_calls: 6,
                missed_calls: 1,
                answer_rate: 0.8,
                incoming_answer_rate: 0.8571,
                unique_callers: 5,
                total_talk_time_ms: 600000,
                avg_talk_time_ms: 75000,
                avg_answer_time_ms: 12000,
                max_answer_time_ms: 28000,
              },
              previous_totals: null,
              by_outcome: [],
              series: [],
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: {
              period: { from: "2026-11-23", to: "2026-11-30", timezone: "UTC" },
              total_calls: 2,
              max_count: 1,
              buckets: [],
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: {
              period: { from: "2026-11-23", to: "2026-11-30", timezone: "UTC" },
              channels: [],
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: {
              period: {
                from: "2026-11-23T00:00:00+00:00",
                to: "2026-11-30T23:59:59+00:00",
                timezone: "UTC",
                granularity: "Day",
              },
              previous_period: null,
              currency_code: "EUR",
              totals: {
                total_amount: "12.50000",
                incoming_amount: "5.00000",
                outgoing_amount: "7.50000",
                charge_count: 4,
                talk_time_ms: 120000,
              },
              previous_totals: null,
              series: [],
              by_channel: [],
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
    admin.setWorkspaceId("ws-1");

    const summary = await admin.analytics.getCallsSummary({
      from: "2026-11-23",
      to: "2026-11-30",
      timezone: "Europe/Malta",
      channel_ids: ["ch-1"],
      compare: false,
      include_series: false,
    });
    expect(summary.totals.total_calls).toBe(10);
    const summaryUrl = new URL(fetchMock.mock.calls[0][0] as string);
    expect(summaryUrl.pathname).toBe("/analytics/calls/summary");
    expect(summaryUrl.searchParams.get("compare")).toBe("0");
    expect(summaryUrl.searchParams.get("include_series")).toBe("0");

    const activity = await admin.analytics.getCallsActivity({
      from: "2026-11-23",
      to: "2026-11-30",
      timezone: "Europe/Malta",
      missed_only: true,
    });
    expect(activity.total_calls).toBe(2);
    const activityUrl = new URL(fetchMock.mock.calls[1][0] as string);
    expect(activityUrl.pathname).toBe("/analytics/calls/activity");
    expect(activityUrl.searchParams.get("missed_only")).toBe("1");

    const perf = await admin.analytics.getChannelPerformance({
      from: "2026-11-23",
      to: "2026-11-30",
      category: ["Incoming"],
      sort_by: "answer_rate",
      sort_dir: "asc",
    });
    expect(perf.channels).toEqual([]);
    const perfUrl = new URL(fetchMock.mock.calls[2][0] as string);
    expect(perfUrl.pathname).toBe("/analytics/channels/performance");
    expect(perfUrl.searchParams.get("sort_by")).toBe("answer_rate");

    const charges = await admin.analytics.getChargesSummary({
      from: "2026-11-23",
      to: "2026-11-30",
      granularity: "Day",
      category: ["OutgoingCall"],
    });
    expect(charges.totals.total_amount).toBe("12.50000");
    const chargesUrl = new URL(fetchMock.mock.calls[3][0] as string);
    expect(chargesUrl.pathname).toBe("/analytics/charges/summary");
    expect(chargesUrl.searchParams.getAll("category[]")).toEqual([
      "OutgoingCall",
    ]);
  });

  it("calls member performance and terse analytics directory endpoints", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: {
              period: {
                from: "2026-12-28T00:00:00+00:00",
                to: "2027-01-03T23:59:59+00:00",
                timezone: "Europe/Malta",
              },
              members: [
                {
                  user_id: "usr-1",
                  total_calls: 112,
                  answered_calls: 97,
                  unanswered_calls: 15,
                  answer_rate: 0.8661,
                  total_talk_time_ms: 4571000,
                  avg_talk_time_ms: 47124,
                  avg_answer_time_ms: 12000,
                  max_answer_time_ms: 33000,
                },
              ],
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: [
              {
                id: "usr-1",
                first_name: "Munaf",
                last_name: "Balluwala",
                extension: "39652",
                avatar_path: null,
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: [{ id: "ch-1", name: "Outbound" }],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      );

    const admin = new TypecallAdmin({
      baseUrl: "https://rest.typecall.dev",
      accessToken: "jwt-token",
      fetch: fetchMock,
    });
    admin.setWorkspaceId("ws-1");

    const members = await admin.analytics.getMemberPerformance({
      from: "2026-12-28",
      to: "2027-01-03",
      timezone: "Europe/Malta",
      category: ["Outgoing"],
      sort_by: "total_talk_time_ms",
      sort_dir: "desc",
      limit: 10,
    });
    expect(members.members).toHaveLength(1);
    expect(members.members[0].user_id).toBe("usr-1");
    const perfUrl = new URL(fetchMock.mock.calls[0][0] as string);
    expect(perfUrl.pathname).toBe("/analytics/members/performance");
    expect(perfUrl.searchParams.getAll("category[]")).toEqual(["Outgoing"]);
    expect(perfUrl.searchParams.get("sort_by")).toBe("total_talk_time_ms");
    expect(perfUrl.searchParams.get("limit")).toBe("10");

    const users = await admin.analytics.listUsers({ channel_ids: ["ch-1"] });
    expect(users[0].extension).toBe("39652");
    const usersUrl = new URL(fetchMock.mock.calls[1][0] as string);
    expect(usersUrl.pathname).toBe("/analytics/users");
    expect(usersUrl.searchParams.getAll("channel_ids[]")).toEqual(["ch-1"]);

    const channels = await admin.analytics.listChannels();
    expect(channels).toEqual([{ id: "ch-1", name: "Outbound" }]);
    const channelsUrl = new URL(fetchMock.mock.calls[2][0] as string);
    expect(channelsUrl.pathname).toBe("/analytics/channels");
  });

  it("validates CallMetric and MemberLeaderboard wallboard pages and widgets", () => {
    const parsed = CreateWallboardRequestSchema.parse({
      name: "AHC Outbound",
      timezone: "Europe/Malta",
      theme: "Dark",
      time_range: "ThisWeek",
      orientation: "Portrait",
      display_duration_ms: 20000,
      pages: [
        {
          id: "p-1",
          name: "Overview",
          layout_mode: "Auto",
          time_range: null,
          display_duration_ms: null,
          widgets: [
            {
              widget_type: "CallMetric",
              widget: {
                id: "w-1",
                layout: { x: 0, y: 0, w: 3, h: 2 },
                title: "Failed Calls",
                metric: "UnansweredCalls",
                filter: { categories: ["Outgoing"], outcomes: [], tag_ids: [] },
              },
            },
            {
              widget_type: "MemberLeaderboard",
              widget: {
                id: "w-2",
                layout: { x: 0, y: 2, w: 4, h: 4 },
                title: "Daily Calls",
                metric: "TotalCalls",
                filter: { categories: ["Outgoing"], outcomes: [], tag_ids: [] },
                time_range: "Today",
                limit: 10,
              },
            },
          ],
        },
      ],
    });
    expect(parsed.orientation).toBe("Portrait");
    expect(parsed.display_duration_ms).toBe(20000);
    expect(parsed.pages).toHaveLength(1);
    expect(parsed.pages?.[0].layout_mode).toBe("Auto");
    expect(parsed.pages?.[0].widgets).toHaveLength(2);
  });
});
