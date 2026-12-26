import type { IntegrationChannel } from "../../../domains/workspace/integration_channel.js";
import type {
  CreateIntegrationChannelRequest,
  UpdateIntegrationChannelRequest,
} from "../dto/integration_channel.js";
import { BaseResourceClient } from "./base.js";

export class IntegrationChannelsClient extends BaseResourceClient<IntegrationChannel> {
  protected override extractSearchTerms(item: IntegrationChannel): string {
    return `${item.integration_id} ${item.channel_id} ${item.role}`.toLowerCase();
  }

  async listAll(force = false): Promise<IntegrationChannel[]> {
    if (this.isLoaded && !force) {
      return this.all();
    }
    const items = await this.transport.requestData<IntegrationChannel[]>(
      "/integration-channels",
    );
    this.setAll(items);
    return items;
  }

  async load(force = false): Promise<IntegrationChannel[]> {
    return this.listAll(force);
  }

  async get(id: string, force = false): Promise<IntegrationChannel> {
    if (!force) {
      const cached = this.find(id);
      if (cached) return cached;
    }
    const item = await this.transport.requestData<IntegrationChannel>(
      `/integration-channels/${id}`,
    );
    this.setItem(item);
    this.bump();
    return item;
  }

  async create(
    data: CreateIntegrationChannelRequest,
  ): Promise<IntegrationChannel> {
    const record = await this.transport.requestData<IntegrationChannel>(
      "/integration-channels",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
    );
    this.setItem(record);
    this.bump();
    return record;
  }

  async update(
    id: string,
    data: UpdateIntegrationChannelRequest,
  ): Promise<IntegrationChannel> {
    const record = await this.transport.requestData<IntegrationChannel>(
      `/integration-channels/${id}`,
      {
        method: "PATCH",
        body: JSON.stringify(data),
      },
    );
    this.setItem(record);
    this.bump();
    return record;
  }

  async delete(id: string): Promise<void> {
    await this.transport.request<void>(`/integration-channels/${id}`, {
      method: "DELETE",
    });
    this.removeItem(id);
    this.bump();
  }

  forIntegration(integrationId: string): IntegrationChannel[] {
    return this.all().filter((ic) => ic.integration_id === integrationId);
  }

  forChannel(channelId: string): IntegrationChannel[] {
    return this.all().filter((ic) => ic.channel_id === channelId);
  }

  findByIntegrationAndChannel(
    integrationId: string,
    channelId: string,
  ): IntegrationChannel | undefined {
    return this.all().find(
      (ic) => ic.integration_id === integrationId && ic.channel_id === channelId,
    );
  }
}
