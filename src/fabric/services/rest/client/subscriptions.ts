import type { Subscription } from "../../../domains/workspace/subscription.js";
import type {
  AddSubscriptionSeatsRequest,
  AddSubscriptionSeatsResponse,
  CreateSubscriptionRequest,
  PreviewSeatChangeRequest,
  SubscriptionChangePreview,
  SubscriptionChangeResponse,
  SubscriptionChangeTiming,
  SubscriptionPlanChangeRequest,
  SubscriptionSeatQuotePreview,
  SubscriptionSeatSummary,
  UpcomingInvoice,
} from "../dto/subscription.js";
import { BaseResourceClient } from "./base.js";

export class SubscriptionsClient extends BaseResourceClient {
  private cachedSubscription: Subscription | null = null;
  private cachedSeats: SubscriptionSeatSummary | null = null;

  override get loaded(): boolean {
    return this.cachedSubscription !== null || this.cachedSeats !== null;
  }

  async get(force = false): Promise<Subscription> {
    if (this.cachedSubscription && !force) {
      return this.cachedSubscription;
    }
    const sub = await this.transport.requestData<Subscription>("/subscription");
    this.cachedSubscription = sub;
    this.bump();
    return sub;
  }

  async load(force = false): Promise<Subscription> {
    return this.get(force);
  }

  current(): Subscription | null {
    return this.cachedSubscription;
  }

  async create(data: CreateSubscriptionRequest): Promise<Subscription> {
    const sub = await this.transport.requestData<Subscription>(
      "/subscription",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
    );
    this.cachedSubscription = sub;
    this.bump();
    return sub;
  }

  previewChange(
    data: SubscriptionPlanChangeRequest,
  ): Promise<SubscriptionChangePreview> {
    return this.transport.requestData<SubscriptionChangePreview>(
      "/subscription/preview",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
    );
  }

  async change(
    data: SubscriptionPlanChangeRequest,
  ): Promise<SubscriptionChangeResponse> {
    const res = await this.transport.request<{
      data: Subscription;
      effective_timing: SubscriptionChangeTiming;
    }>("/subscription/change", {
      method: "POST",
      body: JSON.stringify(data),
    });
    this.cachedSubscription = res.data;
    this.bump();
    return {
      subscription: res.data,
      effective_timing: res.effective_timing,
    };
  }

  upcomingInvoice(): Promise<UpcomingInvoice> {
    return this.transport.requestData<UpcomingInvoice>(
      "/subscription/upcoming-invoice",
    );
  }

  async cancel(): Promise<Subscription> {
    const sub = await this.transport.requestData<Subscription>(
      "/subscription/cancel",
      { method: "POST" },
    );
    this.cachedSubscription = sub;
    this.bump();
    return sub;
  }

  async resume(): Promise<Subscription> {
    const sub = await this.transport.requestData<Subscription>(
      "/subscription/resume",
      { method: "POST" },
    );
    this.cachedSubscription = sub;
    this.bump();
    return sub;
  }

  async seats(force = false): Promise<SubscriptionSeatSummary> {
    if (this.cachedSeats && !force) {
      return this.cachedSeats;
    }
    const summary = await this.transport.requestData<SubscriptionSeatSummary>(
      "/subscription/seats",
    );
    this.cachedSeats = summary;
    this.bump();
    return summary;
  }

  currentSeats(): SubscriptionSeatSummary | null {
    return this.cachedSeats;
  }

  previewSeats(
    data: PreviewSeatChangeRequest,
  ): Promise<SubscriptionSeatQuotePreview> {
    return this.transport.requestData<SubscriptionSeatQuotePreview>(
      "/subscription/seats/preview",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
    );
  }

  async addSeats(
    data: AddSubscriptionSeatsRequest,
  ): Promise<AddSubscriptionSeatsResponse> {
    const res = await this.transport.requestData<AddSubscriptionSeatsResponse>(
      "/subscription/seats",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
    );
    if (res.subscription && res.subscription.id) {
      this.cachedSubscription = res.subscription;
    }
    this.cachedSeats = res.seats;
    this.bump();
    return res;
  }

  override clearCache(): void {
    super.clearCache();
    this.cachedSubscription = null;
    this.cachedSeats = null;
  }
}
