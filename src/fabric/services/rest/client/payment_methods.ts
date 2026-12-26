import type { PaymentMethod } from "../../../domains/workspace/payment_method.js";
import type {
  CreatePaymentMethodRequest,
  CreatePaymentMethodUrlResponse,
  PaymentMethodSetupIntent,
  ReplacePaymentMethodRequest,
} from "../dto/payment_method.js";
import { BaseResourceClient } from "./base.js";

export class PaymentMethodsClient extends BaseResourceClient<PaymentMethod> {
  protected override extractSearchTerms(item: PaymentMethod): string {
    const brand = item.instrument?.brand || "";
    const lastFour = item.instrument?.last_four || "";
    return `${brand} ${lastFour}`.trim().toLowerCase();
  }

  async listAll(force = false): Promise<PaymentMethod[]> {
    if (this.isLoaded && !force) {
      return this.all();
    }
    const items =
      await this.transport.requestData<PaymentMethod[]>("/payment-methods");
    this.setAll(items);
    return items;
  }

  async load(force = false): Promise<PaymentMethod[]> {
    return this.listAll(force);
  }

  async get(id: string, force = false): Promise<PaymentMethod> {
    if (!force) {
      const cached = this.find(id);
      if (cached) return cached;
    }
    const item = await this.transport.requestData<PaymentMethod>(
      `/payment-methods/${id}`,
    );
    this.setItem(item);
    this.bump();
    return item;
  }

  async create(data: CreatePaymentMethodRequest): Promise<PaymentMethod> {
    const item = await this.transport.requestData<PaymentMethod>(
      "/payment-methods",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
    );
    if (item.is_primary) {
      for (const existing of this.items.values()) {
        existing.is_primary = existing.id === item.id;
      }
    }
    this.setItem(item);
    this.bump();
    return item;
  }

  async replace(
    id: string,
    data: ReplacePaymentMethodRequest,
  ): Promise<PaymentMethod> {
    const item = await this.transport.requestData<PaymentMethod>(
      `/payment-methods/${id}/replace`,
      {
        method: "POST",
        body: JSON.stringify(data),
      },
    );
    this.removeItem(id);
    if (item.is_primary) {
      for (const existing of this.items.values()) {
        existing.is_primary = existing.id === item.id;
      }
    }
    this.setItem(item);
    this.bump();
    return item;
  }

  createSetupIntent(): Promise<PaymentMethodSetupIntent> {
    return this.transport.requestData<PaymentMethodSetupIntent>(
      "/payment-methods/setup-intents",
      { method: "POST" },
    );
  }

  getSetupIntent(id: string): Promise<PaymentMethodSetupIntent> {
    return this.transport.requestData<PaymentMethodSetupIntent>(
      `/payment-methods/setup-intents/${id}`,
    );
  }

  async cancelSetupIntent(id: string): Promise<void> {
    await this.transport.request<void>(`/payment-methods/setup-intents/${id}`, {
      method: "DELETE",
    });
  }

  createUrl(): Promise<CreatePaymentMethodUrlResponse> {
    return this.transport.request<CreatePaymentMethodUrlResponse>(
      "/payment-methods/create-url",
    );
  }

  async delete(id: string): Promise<void> {
    await this.transport.request<void>(`/payment-methods/${id}`, {
      method: "DELETE",
    });
    this.removeItem(id);
    this.bump();
  }

  async setAsPrimary(id: string): Promise<PaymentMethod> {
    const paymentMethod = await this.transport.requestData<PaymentMethod>(
      `/payment-methods/${id}/set-as-primary`,
      { method: "POST" },
    );
    for (const item of this.items.values()) {
      item.is_primary = item.id === id;
    }
    this.setItem(paymentMethod);
    this.bump();
    return paymentMethod;
  }
}
