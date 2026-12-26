import type { Automation } from "../../../domains/workspace/automation.js";
import type {
  CreateAutomationRequest,
  TestAutomationRequest,
  TestAutomationResponse,
  UpdateAutomationRequest,
} from "../dto/automation.js";
import { BaseResourceClient } from "./base.js";

export class AutomationsClient extends BaseResourceClient<Automation> {
  protected override extractSearchTerms(item: Automation): string {
    return `${item.name} ${item.description ?? ""} ${item.trigger_event}`.toLowerCase();
  }

  async listAll(force = false): Promise<Automation[]> {
    if (this.isLoaded && !force) {
      return this.all();
    }
    const items =
      await this.transport.requestData<Automation[]>("/automations");
    this.setAll(items);
    return items;
  }

  async load(force = false): Promise<Automation[]> {
    return this.listAll(force);
  }

  async get(id: string, force = false): Promise<Automation> {
    if (!force) {
      const cached = this.find(id);
      if (cached) return cached;
    }
    const item = await this.transport.requestData<Automation>(
      `/automations/${id}`,
    );
    this.setItem(item);
    this.bump();
    return item;
  }

  async create(data: CreateAutomationRequest): Promise<Automation> {
    const item = await this.transport.requestData<Automation>("/automations", {
      method: "POST",
      body: JSON.stringify(data),
    });
    this.setItem(item);
    this.bump();
    return item;
  }

  async update(id: string, data: UpdateAutomationRequest): Promise<Automation> {
    const item = await this.transport.requestData<Automation>(
      `/automations/${id}`,
      {
        method: "PATCH",
        body: JSON.stringify(data),
      },
    );
    this.setItem(item);
    this.bump();
    return item;
  }

  async delete(id: string): Promise<void> {
    await this.transport.request<void>(`/automations/${id}`, {
      method: "DELETE",
    });
    this.removeItem(id);
    this.bump();
  }

  async test(
    id: string,
    data?: TestAutomationRequest,
  ): Promise<TestAutomationResponse> {
    return this.transport.requestData<TestAutomationResponse>(
      `/automations/${id}/test`,
      {
        method: "POST",
        body: JSON.stringify(data ?? {}),
      },
    );
  }

  active(): Automation[] {
    return this.all().filter((a) => a.is_active);
  }
}
