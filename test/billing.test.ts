import { describe, it, expect, vi } from "vitest";
import { TypecallAdmin } from "../src/client";
import {
  CreateWorkspaceRequestSchema,
  UpdateWorkspaceRequestSchema,
} from "../src/fabric/services/rest/dto/workspace";
import {
  AddSubscriptionSeatsRequestSchema,
  CreateSubscriptionRequestSchema,
  PreviewSeatChangeRequestSchema,
  SubscriptionPlanChangeRequestSchema,
} from "../src/fabric/services/rest/dto/subscription";
import {
  BillingError,
  ConflictError,
  isBillingError,
  isConflictError,
} from "../src/fabric/services/rest/errors";
import { PayInvoiceRequestSchema } from "../src/fabric/services/rest/dto/invoice";

function createMockClient(
  handler: (url: string, init?: RequestInit) => Promise<Response>,
) {
  const fetchMock = vi.fn(handler);
  const client = new TypecallAdmin({
    apiKey: "tc_test_key",
    fetch: fetchMock as unknown as typeof fetch,
  });
  client.setWorkspaceId("ws_1");
  return { client, fetchMock };
}

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: status === 200 ? "OK" : "Error",
    json: async () => body,
    text: async () => JSON.stringify(body),
    blob: async () => new Blob([JSON.stringify(body)]),
  } as unknown as Response;
}

describe("Billing, Subscriptions, PaymentMethods, Invoices & Payments", () => {
  it("validates updated workspace and subscription billing DTO schemas", () => {
    expect(
      CreateWorkspaceRequestSchema.parse({ name: "My Workspace" }).name,
    ).toBe("My Workspace");

    expect(
      CreateSubscriptionRequestSchema.parse({
        provider_type: "stripe",
        provider_id: "pm_123",
        plan: "EssentialMonthly",
        seats: 1,
      }).seats,
    ).toBe(1);

    expect(
      UpdateWorkspaceRequestSchema.parse({
        auto_approve_join_requests: true,
      }).auto_approve_join_requests,
    ).toBe(true);

    expect(
      SubscriptionPlanChangeRequestSchema.parse({
        plan_code: "ProMonthly",
        interval_unit: "Month",
      }).plan_code,
    ).toBe("ProMonthly");

    expect(
      PayInvoiceRequestSchema.parse({ payment_method_id: "card_1" })
        .payment_method_id,
    ).toBe("card_1");
  });

  it("supports create, preview, change, upcomingInvoice, cancel, and resume on SubscriptionsClient", async () => {
    const subPayload = {
      id: "sub_1",
      workspace_id: "ws_1",
      number: "SUB-001",
      status: "Active",
      interval: 1,
      interval_unit: "Month",
      trial_days_remaining: 0,
      cancel_at_period_end: false,
      currency: "EUR",
      addons: [],
      taxes: [],
      created_at: "2026-12-01T00:00:00Z",
      updated_at: "2026-12-01T00:00:00Z",
    };

    const { client, fetchMock } = createMockClient(async (url, init) => {
      if (url.endsWith("/subscription") && init?.method === "POST") {
        return jsonResponse(
          { data: { ...subPayload, status: "Trialing" } },
          201,
        );
      }
      if (url.endsWith("/subscription/preview") && init?.method === "POST") {
        return jsonResponse({
          data: {
            effective_timing: "immediate",
            effective_date: "2026-12-26T00:00:00Z",
            plan_code: "ProMonthly",
            plan_name: "Pro",
            interval_unit: "Month",
            seats: 2,
            unit_price: 54,
            currency: "EUR",
            next_payment_amount: 108,
            next_payment_date: "2027-01-26T00:00:00Z",
            proration_lines: [],
            due_today: 36,
          },
        });
      }
      if (url.endsWith("/subscription/change") && init?.method === "POST") {
        return jsonResponse({
          data: subPayload,
          effective_timing: "immediate",
        });
      }
      if (url.endsWith("/subscription/upcoming-invoice")) {
        return jsonResponse({
          data: {
            invoice_date: "2027-01-01T00:00:00Z",
            plan_code: "ProMonthly",
            plan_name: "Pro",
            interval_unit: "Month",
            period_start: "2027-01-01T00:00:00Z",
            period_end: "2027-02-01T00:00:00Z",
            currency: "EUR",
            line_items: [{ label: "Pro (2 seats)", amount: 108 }],
            total_due: 108,
          },
        });
      }
      if (url.endsWith("/subscription/cancel") && init?.method === "POST") {
        return jsonResponse({
          data: { ...subPayload, cancel_at_period_end: true },
        });
      }
      if (url.endsWith("/subscription/resume") && init?.method === "POST") {
        return jsonResponse({
          data: { ...subPayload, cancel_at_period_end: false },
        });
      }
      return jsonResponse({ data: subPayload });
    });

    const created = await client.subscriptions.create({
      provider_type: "stripe",
      provider_id: "pm_verified",
      plan: "ProMonthly",
      seats: 1,
    });
    expect(created.status).toBe("Trialing");
    expect(client.subscriptions.current()?.id).toBe("sub_1");

    const preview = await client.subscriptions.previewChange({
      plan_code: "ProMonthly",
    });
    expect(preview.effective_timing).toBe("immediate");
    expect(preview.due_today).toBe(36);

    const changed = await client.subscriptions.change({
      plan_code: "ProMonthly",
    });
    expect(changed.effective_timing).toBe("immediate");
    expect(changed.subscription.id).toBe("sub_1");

    const upcoming = await client.subscriptions.upcomingInvoice();
    expect(upcoming.total_due).toBe(108);

    const cancelled = await client.subscriptions.cancel();
    expect(cancelled.cancel_at_period_end).toBe(true);

    const resumed = await client.subscriptions.resume();
    expect(resumed.cancel_at_period_end).toBe(false);

    expect(fetchMock).toHaveBeenCalledTimes(6);
  });

  it("supports replace on PaymentMethodsClient with PaymentMethodInstrument", async () => {
    const oldCard = {
      id: "card_old",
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
    };

    const newCard = {
      ...oldCard,
      id: "card_new",
      instrument: {
        brand: "Mastercard" as const,
        last_four: "8888",
        expiry_month: 5,
        expiry_year: 2030,
      },
    };

    const { client } = createMockClient(async (url, init) => {
      if (url.endsWith("/payment-methods") && !init?.method) {
        return jsonResponse({ data: [oldCard] });
      }
      if (
        url.endsWith("/payment-methods/card_old/replace") &&
        init?.method === "POST"
      ) {
        return jsonResponse({ data: newCard });
      }
      return jsonResponse({ data: [] });
    });

    await client.paymentMethods.listAll();
    expect(client.paymentMethods.all()).toHaveLength(1);

    const replaced = await client.paymentMethods.replace("card_old", {
      provider_type: "stripe",
      provider_id: "pm_new",
    });
    expect(replaced.id).toBe("card_new");
    expect(client.paymentMethods.find("card_old")).toBeUndefined();
    expect(client.paymentMethods.find("card_new")?.instrument.brand).toBe(
      "Mastercard",
    );
  });

  it("supports downloadReceipt and pay on InvoicesClient, and listAll/forInvoice on PaymentsClient", async () => {
    const invoicePayload = {
      id: "inv_1",
      workspace_id: "ws_1",
      number: "INV-001",
      issue_date: "2026-12-01T00:00:00Z",
      due_date: "2026-12-10T00:00:00Z",
      paid_at: "2026-12-02T00:00:00Z",
      currency: "EUR",
      total: { currency_code: "EUR", units: 54, nanos: 0 },
      balance: { currency_code: "EUR", units: 0, nanos: 0 },
      status: "Paid",
      line_items: [],
      discounts: [],
      created_at: "2026-12-01T00:00:00Z",
      updated_at: "2026-12-02T00:00:00Z",
    };

    const paymentPayload = {
      id: "pay_1",
      workspace_id: "ws_1",
      invoice_id: "inv_1",
      amount: { currency_code: "EUR", units: 54, nanos: 0 },
      status: "Succeeded",
      instrument_type: "Card",
      instrument: { brand: "Visa", last_four: "4242" },
      attempted_at: "2026-12-02T00:00:00Z",
      created_at: "2026-12-02T00:00:00Z",
      updated_at: "2026-12-02T00:00:00Z",
    };

    const { client } = createMockClient(async (url, init) => {
      if (url.endsWith("/invoices/inv_1/receipt")) {
        return {
          ok: true,
          status: 200,
          blob: async () => new Blob(["%PDF"]),
        } as unknown as Response;
      }
      if (url.endsWith("/invoices/inv_1/pay") && init?.method === "POST") {
        return jsonResponse({
          data: { status: "paid", invoice: invoicePayload },
        });
      }
      if (url.endsWith("/payments")) {
        return jsonResponse({ data: [paymentPayload] });
      }
      return jsonResponse({ data: [] });
    });

    const receipt = await client.invoices.downloadReceipt("inv_1");
    expect(receipt).toBeInstanceOf(Blob);

    const paid = await client.invoices.pay("inv_1", {
      payment_method_id: "card_1",
    });
    expect(paid.status).toBe("paid");
    expect(client.invoices.find("inv_1")?.status).toBe("Paid");

    const payments = await client.payments.listAll();
    expect(payments).toHaveLength(1);
    expect(client.billing.payments.forInvoice("inv_1")).toHaveLength(1);
    expect(client.billing.payments.forInvoice("inv_other")).toHaveLength(0);
  });

  it("supports createSetupIntent, getSetupIntent, and cancelSetupIntent on PaymentMethodsClient", async () => {
    const { client, fetchMock } = createMockClient(async (url, init) => {
      if (
        url.endsWith("/payment-methods/setup-intents") &&
        init?.method === "POST"
      ) {
        return jsonResponse(
          {
            data: {
              id: "seti_1",
              client_secret: "seti_1_secret",
              status: "requires_payment_method",
              payment_method_id: null,
              card: null,
              error_code: null,
              error_message: null,
            },
          },
          201,
        );
      }
      if (
        url.endsWith("/payment-methods/setup-intents/seti_1") &&
        !init?.method
      ) {
        return jsonResponse({
          data: {
            id: "seti_1",
            client_secret: "seti_1_secret",
            status: "succeeded",
            payment_method_id: "pm_verified_1",
            card: {
              brand: "Visa",
              last_four: "4242",
              expiry_month: 4,
              expiry_year: 2030,
            },
            error_code: null,
            error_message: null,
          },
        });
      }
      if (
        url.endsWith("/payment-methods/setup-intents/seti_1") &&
        init?.method === "DELETE"
      ) {
        return { ok: true, status: 204 } as unknown as Response;
      }
      return jsonResponse({ data: null }, 404);
    });

    const created = await client.paymentMethods.createSetupIntent();
    expect(created.id).toBe("seti_1");
    expect(created.client_secret).toBe("seti_1_secret");

    const fetched = await client.paymentMethods.getSetupIntent("seti_1");
    expect(fetched.status).toBe("succeeded");
    expect(fetched.payment_method_id).toBe("pm_verified_1");
    expect(fetched.card?.brand).toBe("Visa");

    await client.paymentMethods.cancelSetupIntent("seti_1");
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("supports seats, previewSeats, and addSeats on SubscriptionsClient", async () => {
    expect(
      PreviewSeatChangeRequestSchema.parse({ delta_seats: 2 }).delta_seats,
    ).toBe(2);
    expect(
      AddSubscriptionSeatsRequestSchema.parse({
        delta_seats: 1,
        quote_token: "tok_123",
      }).quote_token,
    ).toBe("tok_123");

    const seatsSummary = {
      assigned_seats: 2,
      paid_seats: 3,
      available_seats: 1,
      invited_count: 0,
      has_valid_payment_method: true,
      can_purchase_seats_inline: true,
      max_seats: 100,
      plan_code: "ProMonthly",
      plan_name: "Pro",
      billing_cycle: "Month" as const,
      unit_price: 54,
      currency: "EUR",
      next_invoice_date: "2027-01-26T00:00:00.000Z",
      pending_adjustment: null,
    };

    const quotePayload = {
      quote_token: "tok_abc",
      current_paid_seats: 3,
      new_paid_seats: 4,
      delta_seats: 1,
      assigned_seats: 2,
      available_seats: 1,
      proration_period: "Dec 27 – Jan 26",
      proration_period_start: "2026-12-27T00:00:00.000Z",
      proration_period_end: "2027-01-26T00:00:00.000Z",
      prorated_amount: 27,
      unit_price: 54,
      renewal_amount: 216,
      next_invoice_date: "2027-01-26T00:00:00.000Z",
      total_due: 243,
      currency: "EUR",
    };

    const updatedSub = {
      id: "sub_1",
      workspace_id: "ws_1",
      number: "SUB-001",
      status: "Active",
      interval: 1,
      interval_unit: "Month",
      trial_days_remaining: 0,
      cancel_at_period_end: false,
      currency: "EUR",
      plan: { code: "ProMonthly", seats: 4 },
      addons: [],
      taxes: [],
      created_at: "2026-12-01T00:00:00Z",
      updated_at: "2026-12-27T00:00:00Z",
    };

    const { client, fetchMock } = createMockClient(async (url, init) => {
      if (url.endsWith("/subscription/seats") && !init?.method) {
        return jsonResponse({ data: seatsSummary });
      }
      if (
        url.endsWith("/subscription/seats/preview") &&
        init?.method === "POST"
      ) {
        return jsonResponse({ data: quotePayload });
      }
      if (url.endsWith("/subscription/seats") && init?.method === "POST") {
        return jsonResponse({
          data: {
            subscription: updatedSub,
            seats: { ...seatsSummary, paid_seats: 4, available_seats: 2 },
          },
        });
      }
      return jsonResponse({ data: null }, 404);
    });

    const summary = await client.subscriptions.seats();
    expect(summary.paid_seats).toBe(3);
    expect(client.subscriptions.currentSeats()?.available_seats).toBe(1);

    // Cached call should not hit network
    await client.subscriptions.seats();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const preview = await client.subscriptions.previewSeats({ delta_seats: 1 });
    expect(preview.quote_token).toBe("tok_abc");
    expect(preview.prorated_amount).toBe(27);

    const added = await client.subscriptions.addSeats({
      delta_seats: 1,
      quote_token: preview.quote_token,
    });
    expect(added.seats.paid_seats).toBe(4);
    expect(client.subscriptions.currentSeats()?.paid_seats).toBe(4);
    expect(client.subscriptions.current()?.plan?.seats).toBe(4);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("parses SeatAvailabilityChanged 409 conflicts and 402/403 BillingError responses", async () => {
    const refreshedQuote = {
      quote_token: "tok_fresh",
      current_paid_seats: 4,
      new_paid_seats: 5,
      delta_seats: 1,
      assigned_seats: 4,
      available_seats: 0,
      proration_period: "Dec 27 – Jan 26",
      proration_period_start: "2026-12-27T00:00:00.000Z",
      proration_period_end: "2027-01-26T00:00:00.000Z",
      prorated_amount: 27,
      unit_price: 54,
      renewal_amount: 270,
      next_invoice_date: "2027-01-26T00:00:00.000Z",
      total_due: 297,
      currency: "EUR",
    };

    let call = 0;
    const { client } = createMockClient(async () => {
      call += 1;
      if (call === 1) {
        return jsonResponse(
          {
            conflict_type: "SeatAvailabilityChanged",
            conflict: { quote: refreshedQuote },
          },
          409,
        );
      }
      if (call === 2) {
        return jsonResponse(
          {
            code: "PAYMENT_METHOD_REQUIRED",
            message: "A valid payment method is required.",
          },
          402,
        );
      }
      if (call === 3) {
        return jsonResponse(
          {
            code: "SEAT_LIMIT_REACHED",
            message: "Seat limit reached.",
          },
          403,
        );
      }
      return jsonResponse(
        {
          code: "BILLING_UPDATE_FAILED",
          message: "Card declined.",
        },
        402,
      );
    });

    await expect(
      client.subscriptions.addSeats({ delta_seats: 1, quote_token: "tok_old" }),
    ).rejects.toSatisfy((err: unknown) => {
      expect(err).toBeInstanceOf(ConflictError);
      expect(isConflictError(err)).toBe(true);
      const ce = err as ConflictError;
      expect(ce.reason?.conflict_type).toBe("SeatAvailabilityChanged");
      if (ce.reason?.conflict_type === "SeatAvailabilityChanged") {
        expect(ce.reason.conflict.quote.quote_token).toBe("tok_fresh");
      }
      return true;
    });

    await expect(
      client.subscriptions.addSeats({ delta_seats: 1 }),
    ).rejects.toSatisfy((err: unknown) => {
      expect(err).toBeInstanceOf(BillingError);
      expect(isBillingError(err)).toBe(true);
      expect((err as BillingError).code).toBe("PAYMENT_METHOD_REQUIRED");
      expect((err as BillingError).status).toBe(402);
      return true;
    });

    await expect(
      client.subscriptions.addSeats({ delta_seats: 1 }),
    ).rejects.toSatisfy((err: unknown) => {
      expect(err).toBeInstanceOf(BillingError);
      expect((err as BillingError).code).toBe("SEAT_LIMIT_REACHED");
      expect((err as BillingError).status).toBe(403);
      return true;
    });

    await expect(
      client.subscriptions.addSeats({ delta_seats: 1 }),
    ).rejects.toSatisfy((err: unknown) => {
      expect(err).toBeInstanceOf(BillingError);
      expect((err as BillingError).code).toBe("BILLING_UPDATE_FAILED");
      expect((err as BillingError).status).toBe(402);
      return true;
    });
  });
});
