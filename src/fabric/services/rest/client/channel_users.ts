import type { ChannelUser } from "../../../domains/workspace/channel_user.js";
import type {
  CreateChannelUserRequest,
  UpdateChannelUserRequest,
} from "../dto/channel_user.js";
import { BaseResourceClient } from "./base.js";

export class ChannelUsersClient extends BaseResourceClient<ChannelUser> {
  protected override extractSearchTerms(item: ChannelUser): string {
    return `${item.channel_id} ${item.user_id} ${item.role}`.toLowerCase();
  }

  async listAll(force = false): Promise<ChannelUser[]> {
    if (this.isLoaded && !force) {
      return this.all();
    }
    const items =
      await this.transport.requestData<ChannelUser[]>("/channel-users");
    this.setAll(items);
    return items;
  }

  async load(force = false): Promise<ChannelUser[]> {
    return this.listAll(force);
  }

  async get(id: string, force = false): Promise<ChannelUser> {
    if (!force) {
      const cached = this.find(id);
      if (cached) return cached;
    }
    const item = await this.transport.requestData<ChannelUser>(
      `/channel-users/${id}`,
    );
    this.setItem(item);
    this.bump();
    return item;
  }

  async create(data: CreateChannelUserRequest): Promise<ChannelUser> {
    const channelUser = await this.transport.requestData<ChannelUser>(
      "/channel-users",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
    );
    this.setItem(channelUser);
    this.bump();
    return channelUser;
  }

  async update(
    id: string,
    data: UpdateChannelUserRequest,
  ): Promise<ChannelUser> {
    const channelUser = await this.transport.requestData<ChannelUser>(
      `/channel-users/${id}`,
      {
        method: "PATCH",
        body: JSON.stringify(data),
      },
    );
    this.setItem(channelUser);
    this.bump();
    return channelUser;
  }

  async delete(id: string): Promise<void> {
    await this.transport.request<void>(`/channel-users/${id}`, {
      method: "DELETE",
    });
    this.removeItem(id);
    this.bump();
  }

  forChannel(channelId: string): ChannelUser[] {
    return this.all().filter((cu) => cu.channel_id === channelId);
  }

  forUser(userId: string): ChannelUser[] {
    return this.all().filter((cu) => cu.user_id === userId);
  }

  findByChannelAndUser(
    channelId: string,
    userId: string,
  ): ChannelUser | undefined {
    return this.all().find(
      (cu) => cu.channel_id === channelId && cu.user_id === userId,
    );
  }
}
