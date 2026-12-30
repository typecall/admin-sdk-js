import type { Automation } from "../../../domains/workspace/automation.js";
import type {
  CreateAutomationRequest,
  ListAutomationLogsRequest,
  PaginatedAutomationLogsResponse,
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

  async listLogs(
    id: string,
    params: ListAutomationLogsRequest = {},
  ): Promise<PaginatedAutomationLogsResponse> {
    const query = new URLSearchParams();
    if (params.status) query.append("status", params.status);
    if (params.is_test !== undefined) {
      query.append("is_test", params.is_test ? "true" : "false");
    }
    if (params.from) query.append("from", params.from);
    if (params.to) query.append("to", params.to);
    if (params.page !== undefined) query.append("page", String(params.page));
    if (params.per_page !== undefined) {
      query.append("per_page", String(params.per_page));
    }

    const qs = query.toString();
    const queryString = qs ? `?${qs}` : "";

    return this.transport.request<PaginatedAutomationLogsResponse>(
      `/automations/${id}/logs${queryString}`,
    );
  }

  active(): Automation[] {
    return this.all().filter((a) => a.is_active);
  }
}
