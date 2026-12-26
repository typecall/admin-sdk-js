import type { Subscription } from "../../../domains/workspace/subscription.js";
import type {
  PlanCatalogEntry,
  SubscriptionChangePreview,
  SubscriptionChangeResponse,
  SubscriptionChangeTiming,
  SubscriptionPlanChangeRequest,
  UpcomingInvoice,
} from "../dto/subscription.js";
import { BaseResourceClient } from "./base.js";

export class SubscriptionsClient extends BaseResourceClient {
  private cachedSubscription: Subscription | null = null;
  private cachedPlans: PlanCatalogEntry[] | null = null;

  async plans(force = false): Promise<PlanCatalogEntry[]> {
    if (this.cachedPlans && !force) {
      return this.cachedPlans;
    }
    const entries =
      await this.transport.requestData<PlanCatalogEntry[]>("/plans");
    this.cachedPlans = entries;
    this.bump();
    return entries;
  }

  currentPlans(): PlanCatalogEntry[] | null {
    return this.cachedPlans;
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

  override clearCache(): void {
    super.clearCache();
    this.cachedSubscription = null;
    this.cachedPlans = null;
  }
}
