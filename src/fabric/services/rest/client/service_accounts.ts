import type { ServiceAccount } from "../../../domains/workspace/service_account.js";
import type {
  ApproveServiceAccountCodeRequest,
  ListServiceAccountsParams,
} from "../dto/service_account.js";
import { BaseResourceClient } from "./base.js";

export class ServiceAccountsClient extends BaseResourceClient<ServiceAccount> {
  protected override extractSearchTerms(item: ServiceAccount): string {
    return `${item.name} ${item.scope_type} ${item.status}`.toLowerCase();
  }

  async listAll(force = false): Promise<ServiceAccount[]> {
    if (this.isLoaded && !force) {
      return this.all();
    }
    const items =
      await this.transport.requestData<ServiceAccount[]>("/service-accounts");
    this.setAll(items);
    return items;
  }

  async load(force = false): Promise<ServiceAccount[]> {
    return this.listAll(force);
  }

  async list(params?: ListServiceAccountsParams): Promise<ServiceAccount[]> {
    if (!params) {
      return this.listAll();
    }

    const query = new URLSearchParams();
    if (params.scope_type) query.append("scope_type", params.scope_type);
    if (params.scope_id) query.append("scope_id", params.scope_id);

    const qs = query.toString();
    if (!qs) {
      return this.listAll();
    }

    return this.transport.requestData<ServiceAccount[]>(
      `/service-accounts?${qs}`,
    );
  }

  async approveCode(
    data: ApproveServiceAccountCodeRequest,
  ): Promise<ServiceAccount> {
    const item = await this.transport.requestData<ServiceAccount>(
      "/service-accounts/code/approve",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
    );
    this.setItem(item);
    this.bump();
    return item;
  }

  async delete(id: string): Promise<void> {
    await this.transport.request<void>(`/service-accounts/${id}`, {
      method: "DELETE",
    });
    this.removeItem(id);
    this.bump();
  }

  active(): ServiceAccount[] {
    return this.all().filter((sa) => sa.status === "Active");
  }
}
