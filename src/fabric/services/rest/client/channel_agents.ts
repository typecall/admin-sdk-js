import type { ChannelAgent } from "../../../domains/workspace/channel_agent.js";
import type {
  CreateChannelAgentRequest,
  UpdateChannelAgentRequest,
} from "../dto/channel_agent.js";
import { BaseResourceClient } from "./base.js";

export class ChannelAgentsClient extends BaseResourceClient<ChannelAgent> {
  protected override extractSearchTerms(item: ChannelAgent): string {
    return `${item.channel_id} ${item.agent_id} ${item.instructions || ""}`.toLowerCase();
  }

  async listAll(force = false): Promise<ChannelAgent[]> {
    if (this.isLoaded && !force) {
      return this.all();
    }
    const items =
      await this.transport.requestData<ChannelAgent[]>("/channel-agents");
    this.setAll(items);
    return items;
  }

  async load(force = false): Promise<ChannelAgent[]> {
    return this.listAll(force);
  }

  async get(id: string, force = false): Promise<ChannelAgent> {
    if (!force) {
      const cached = this.find(id);
      if (cached) return cached;
    }
    const item = await this.transport.requestData<ChannelAgent>(
      `/channel-agents/${id}`,
    );
    this.setItem(item);
    this.bump();
    return item;
  }

  async create(data: CreateChannelAgentRequest): Promise<ChannelAgent> {
    const channelAgent = await this.transport.requestData<ChannelAgent>(
      "/channel-agents",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
    );
    this.setItem(channelAgent);
    this.bump();
    return channelAgent;
  }

  async update(
    id: string,
    data: UpdateChannelAgentRequest,
  ): Promise<ChannelAgent> {
    const channelAgent = await this.transport.requestData<ChannelAgent>(
      `/channel-agents/${id}`,
      {
        method: "PATCH",
        body: JSON.stringify(data),
      },
    );
    this.setItem(channelAgent);
    this.bump();
    return channelAgent;
  }

  async delete(id: string): Promise<void> {
    await this.transport.request<void>(`/channel-agents/${id}`, {
      method: "DELETE",
    });
    this.removeItem(id);
    this.bump();
  }

  forChannel(channelId: string): ChannelAgent[] {
    return this.all().filter((ca) => ca.channel_id === channelId);
  }

  forAgent(agentId: string): ChannelAgent[] {
    return this.all().filter((ca) => ca.agent_id === agentId);
  }

  findByChannelAndAgent(
    channelId: string,
    agentId: string,
  ): ChannelAgent | undefined {
    return this.all().find(
      (ca) => ca.channel_id === channelId && ca.agent_id === agentId,
    );
  }
}
