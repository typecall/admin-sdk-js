import type { Wallboard } from "../../../domains/workspace/wallboard.js";
import type {
  CreateWallboardRequest,
  UpdateWallboardRequest,
  WallboardSnapshot,
} from "../dto/wallboard.js";
import { BaseResourceClient } from "./base.js";

export class WallboardsClient extends BaseResourceClient<Wallboard> {
  protected override extractSearchTerms(item: Wallboard): string {
    return `${item.name} ${item.timezone} ${item.theme}`.toLowerCase();
  }

  async listAll(force = false): Promise<Wallboard[]> {
    if (this.isLoaded && !force) {
      return this.all();
    }
    const items = await this.transport.requestData<Wallboard[]>("/wallboards");
    this.setAll(items);
    return items;
  }

  async load(force = false): Promise<Wallboard[]> {
    return this.listAll(force);
  }

  async get(id: string, force = false): Promise<Wallboard> {
    if (!force) {
      const cached = this.find(id);
      if (cached) return cached;
    }
    const item = await this.transport.requestData<Wallboard>(
      `/wallboards/${id}`,
    );
    this.setItem(item);
    this.bump();
    return item;
  }

  async getSnapshot(id: string): Promise<WallboardSnapshot> {
    return this.transport.requestData<WallboardSnapshot>(
      `/wallboards/${id}/snapshot`,
    );
  }

  async create(data: CreateWallboardRequest): Promise<Wallboard> {
    const item = await this.transport.requestData<Wallboard>("/wallboards", {
      method: "POST",
      body: JSON.stringify(data),
    });
    this.setItem(item);
    this.bump();
    return item;
  }

  async update(id: string, data: UpdateWallboardRequest): Promise<Wallboard> {
    const item = await this.transport.requestData<Wallboard>(
      `/wallboards/${id}`,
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
    await this.transport.request<void>(`/wallboards/${id}`, {
      method: "DELETE",
    });
    this.removeItem(id);
    this.bump();
  }
}
