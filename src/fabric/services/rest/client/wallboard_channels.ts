import type { WallboardChannel } from "../../../domains/workspace/wallboard_channel.js";
import type { CreateWallboardChannelRequest } from "../dto/wallboard_channel.js";
import { BaseResourceClient } from "./base.js";

export class WallboardChannelsClient extends BaseResourceClient<WallboardChannel> {
  protected override extractSearchTerms(item: WallboardChannel): string {
    return `${item.wallboard_id} ${item.channel_id}`.toLowerCase();
  }

  async listAll(force = false): Promise<WallboardChannel[]> {
    if (this.isLoaded && !force) {
      return this.all();
    }
    const items = await this.transport.requestData<WallboardChannel[]>(
      "/wallboard-channels",
    );
    this.setAll(items);
    return items;
  }

  async load(force = false): Promise<WallboardChannel[]> {
    return this.listAll(force);
  }

  async get(id: string, force = false): Promise<WallboardChannel> {
    if (!force) {
      const cached = this.find(id);
      if (cached) return cached;
    }
    const item = await this.transport.requestData<WallboardChannel>(
      `/wallboard-channels/${id}`,
    );
    this.setItem(item);
    this.bump();
    return item;
  }

  async create(data: CreateWallboardChannelRequest): Promise<WallboardChannel> {
    const record = await this.transport.requestData<WallboardChannel>(
      "/wallboard-channels",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
    );
    this.setItem(record);
    this.bump();
    return record;
  }

  async delete(id: string): Promise<void> {
    await this.transport.request<void>(`/wallboard-channels/${id}`, {
      method: "DELETE",
    });
    this.removeItem(id);
    this.bump();
  }

  forWallboard(wallboardId: string): WallboardChannel[] {
    return this.all().filter((wc) => wc.wallboard_id === wallboardId);
  }

  forChannel(channelId: string): WallboardChannel[] {
    return this.all().filter((wc) => wc.channel_id === channelId);
  }

  findByWallboardAndChannel(
    wallboardId: string,
    channelId: string,
  ): WallboardChannel | undefined {
    return this.all().find(
      (wc) => wc.wallboard_id === wallboardId && wc.channel_id === channelId,
    );
  }
}
