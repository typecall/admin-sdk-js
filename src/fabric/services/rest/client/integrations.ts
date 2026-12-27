import type {
  ConnectNotionIntegrationRequest,
  CreateIntegrationRequest,
  ListNotionPagesParams,
  ListNotionPagesResponse,
  RestIntegration,
  UpdateIntegrationRequest,
} from "../dto/integration.js";
import { BaseResourceClient } from "./base.js";

export class IntegrationsClient extends BaseResourceClient<RestIntegration> {
  protected override extractSearchTerms(item: RestIntegration): string {
    return `${item.platform} ${item.id}`.toLowerCase();
  }

  async listAll(force = false): Promise<RestIntegration[]> {
    if (this.isLoaded && !force) {
      return this.all();
    }
    const items =
      await this.transport.requestData<RestIntegration[]>("/integrations");
    this.setAll(items);
    return items;
  }

  async load(force = false): Promise<RestIntegration[]> {
    return this.listAll(force);
  }

  async get(id: string, force = false): Promise<RestIntegration> {
    if (!force) {
      const cached = this.find(id);
      if (cached) return cached;
    }
    const item = await this.transport.requestData<RestIntegration>(
      `/integrations/${id}`,
    );
    this.setItem(item);
    this.bump();
    return item;
  }

  async create(data: CreateIntegrationRequest): Promise<RestIntegration> {
    const item = await this.transport.requestData<RestIntegration>(
      "/integrations",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
    );
    this.setItem(item);
    this.bump();
    return item;
  }

  async update(
    id: string,
    data: UpdateIntegrationRequest,
  ): Promise<RestIntegration> {
    const item = await this.transport.requestData<RestIntegration>(
      `/integrations/${id}`,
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
    await this.transport.request<void>(`/integrations/${id}`, {
      method: "DELETE",
    });
    this.removeItem(id);
    this.bump();
  }

  async connectNotion(
    data: ConnectNotionIntegrationRequest,
  ): Promise<RestIntegration> {
    const item = await this.transport.requestData<RestIntegration>(
      "/integrations/notion/connect",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
    );
    this.setItem(item);
    this.bump();
    return item;
  }

  async listNotionPages(
    id: string,
    params?: ListNotionPagesParams,
  ): Promise<ListNotionPagesResponse> {
    const query = new URLSearchParams();
    if (params?.search !== undefined && params.search.trim() !== "") {
      query.append("search", params.search.trim());
    }
    const qs = query.toString();
    const path = qs
      ? `/integrations/notion/${id}/pages?${qs}`
      : `/integrations/notion/${id}/pages`;

    return this.transport.requestData<ListNotionPagesResponse>(path);
  }

  active(): RestIntegration[] {
    return this.all().filter((i) => i.is_active);
  }
}
