import type { Payment } from "../../../domains/workspace/payment.js";
import { BaseResourceClient } from "./base.js";

export class PaymentsClient extends BaseResourceClient<Payment> {
  protected override extractSearchTerms(item: Payment): string {
    const parts: string[] = [item.status, item.instrument_type];
    if (item.invoice_id) parts.push(item.invoice_id);
    if (item.instrument_type === "Card") {
      if (item.instrument.brand) parts.push(item.instrument.brand);
      if (item.instrument.last_four) parts.push(item.instrument.last_four);
    } else if (item.instrument_type === "BankTransfer") {
      if (item.instrument.bank_name) parts.push(item.instrument.bank_name);
      if (item.instrument.reference) parts.push(item.instrument.reference);
    } else if (item.instrument_type === "Other") {
      if (item.instrument.label) parts.push(item.instrument.label);
      if (item.instrument.reference) parts.push(item.instrument.reference);
    } else if ("reference" in item.instrument && item.instrument.reference) {
      parts.push(item.instrument.reference);
    }
    return parts.join(" ").toLowerCase();
  }

  async listAll(force = false): Promise<Payment[]> {
    if (this.isLoaded && !force) {
      return this.all();
    }
    const items = await this.transport.requestData<Payment[]>("/payments");
    this.setAll(items);
    return items;
  }

  async load(force = false): Promise<Payment[]> {
    return this.listAll(force);
  }

  async get(id: string, force = false): Promise<Payment> {
    if (!force) {
      const cached = this.find(id);
      if (cached) return cached;
    }
    const item = await this.transport.requestData<Payment>(`/payments/${id}`);
    this.setItem(item);
    this.bump();
    return item;
  }

  forInvoice(invoiceId: string): Payment[] {
    return this.all().filter((p) => p.invoice_id === invoiceId);
  }
}
