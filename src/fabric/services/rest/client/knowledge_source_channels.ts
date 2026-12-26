import type { KnowledgeSourceChannel } from "../../../domains/workspace/knowledge_source_channel.js";
import type { CreateKnowledgeSourceChannelRequest } from "../dto/knowledge_source_channel.js";
import { BaseResourceClient } from "./base.js";

export class KnowledgeSourceChannelsClient extends BaseResourceClient<KnowledgeSourceChannel> {
  protected override extractSearchTerms(item: KnowledgeSourceChannel): string {
    return `${item.knowledge_source_id} ${item.channel_id}`.toLowerCase();
  }

  async listAll(force = false): Promise<KnowledgeSourceChannel[]> {
    if (this.isLoaded && !force) {
      return this.all();
    }
    const items = await this.transport.requestData<KnowledgeSourceChannel[]>(
      "/knowledge-source-channels",
    );
    this.setAll(items);
    return items;
  }

  async load(force = false): Promise<KnowledgeSourceChannel[]> {
    return this.listAll(force);
  }

  async get(id: string, force = false): Promise<KnowledgeSourceChannel> {
    if (!force) {
      const cached = this.find(id);
      if (cached) return cached;
    }
    const item = await this.transport.requestData<KnowledgeSourceChannel>(
      `/knowledge-source-channels/${id}`,
    );
    this.setItem(item);
    this.bump();
    return item;
  }

  async create(
    data: CreateKnowledgeSourceChannelRequest,
  ): Promise<KnowledgeSourceChannel> {
    const record = await this.transport.requestData<KnowledgeSourceChannel>(
      "/knowledge-source-channels",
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
    await this.transport.request<void>(`/knowledge-source-channels/${id}`, {
      method: "DELETE",
    });
    this.removeItem(id);
    this.bump();
  }

  forKnowledgeSource(knowledgeSourceId: string): KnowledgeSourceChannel[] {
    return this.all().filter(
      (ksc) => ksc.knowledge_source_id === knowledgeSourceId,
    );
  }

  forChannel(channelId: string): KnowledgeSourceChannel[] {
    return this.all().filter((ksc) => ksc.channel_id === channelId);
  }

  findByKnowledgeSourceAndChannel(
    knowledgeSourceId: string,
    channelId: string,
  ): KnowledgeSourceChannel | undefined {
    return this.all().find(
      (ksc) =>
        ksc.knowledge_source_id === knowledgeSourceId &&
        ksc.channel_id === channelId,
    );
  }
}
