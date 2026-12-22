import type { WebWidget } from "../../../domains/workspace/web_widget.js";
import type {
  CreateWebWidgetRequest,
  ListWebWidgetsParams,
  UpdateWebWidgetRequest,
} from "../dto/web_widget.js";
import { BaseResourceClient } from "./base.js";

export class WebWidgetsClient extends BaseResourceClient<WebWidget> {
  protected override extractSearchTerms(item: WebWidget): string {
    return `${item.name} ${item.status} ${item.appearance.company_name}`.toLowerCase();
  }

  async listAll(force = false): Promise<WebWidget[]> {
    if (this.isLoaded && !force) {
      return this.all();
    }
    const items = await this.transport.requestData<WebWidget[]>("/web-widgets");
    this.setAll(items);
    return items;
  }

  async load(force = false): Promise<WebWidget[]> {
    return this.listAll(force);
  }

  async list(params?: ListWebWidgetsParams): Promise<WebWidget[]> {
    if (!params) {
      return this.listAll();
    }

    const query = new URLSearchParams();
    if (params.search !== undefined && params.search !== "") {
      query.append("search", params.search);
    }
    if (params.status) query.append("status", params.status);
    if (params.feature) query.append("feature", params.feature);

    const qs = query.toString();
    if (!qs) {
      return this.listAll();
    }

    return this.transport.requestData<WebWidget[]>(`/web-widgets?${qs}`);
  }

  async get(id: string, force = false): Promise<WebWidget> {
    if (!force) {
      const cached = this.find(id);
      if (cached) return cached;
    }
    const item = await this.transport.requestData<WebWidget>(
      `/web-widgets/${id}`,
    );
    this.setItem(item);
    this.bump();
    return item;
  }

  async create(data: CreateWebWidgetRequest): Promise<WebWidget> {
    const item = await this.transport.requestData<WebWidget>("/web-widgets", {
      method: "POST",
      body: JSON.stringify(data),
    });
    this.setItem(item);
    this.bump();
    return item;
  }

  async update(id: string, data: UpdateWebWidgetRequest): Promise<WebWidget> {
    const item = await this.transport.requestData<WebWidget>(
      `/web-widgets/${id}`,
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
    await this.transport.request<void>(`/web-widgets/${id}`, {
      method: "DELETE",
    });
    this.removeItem(id);
    this.bump();
  }

  async publish(id: string): Promise<WebWidget> {
    const item = await this.transport.requestData<WebWidget>(
      `/web-widgets/${id}/publish`,
      {
        method: "POST",
      },
    );
    this.setItem(item);
    this.bump();
    return item;
  }

  async pause(id: string): Promise<WebWidget> {
    const item = await this.transport.requestData<WebWidget>(
      `/web-widgets/${id}/pause`,
      {
        method: "POST",
      },
    );
    this.setItem(item);
    this.bump();
    return item;
  }

  async resume(id: string): Promise<WebWidget> {
    const item = await this.transport.requestData<WebWidget>(
      `/web-widgets/${id}/resume`,
      {
        method: "POST",
      },
    );
    this.setItem(item);
    this.bump();
    return item;
  }

  live(): WebWidget[] {
    return this.all().filter((w) => w.status === "Live");
  }
}
