import type {
  KnowledgeSource,
  KnowledgeSourceContentType,
} from "../../../domains/workspace/knowledge_source.js";
import type {
  CreateKnowledgeSourceRequest,
  DiscoverWebsiteRequest,
  DiscoverWebsiteResponse,
  ListKnowledgeSourcesParams,
  UpdateKnowledgeSourceRequest,
} from "../dto/knowledge_source.js";
import { BaseResourceClient } from "./base.js";

export class KnowledgeSourcesClient extends BaseResourceClient<KnowledgeSource> {
  protected override extractSearchTerms(item: KnowledgeSource): string {
    return `${item.name} ${item.content_type} ${item.status} ${item.audience}`.toLowerCase();
  }

  async listAll(force = false): Promise<KnowledgeSource[]> {
    if (this.isLoaded && !force) {
      return this.all();
    }
    const items =
      await this.transport.requestData<KnowledgeSource[]>("/knowledge-sources");
    this.setAll(items);
    return items;
  }

  async load(force = false): Promise<KnowledgeSource[]> {
    return this.listAll(force);
  }

  async list(
    params?: ListKnowledgeSourcesParams,
  ): Promise<KnowledgeSource[]> {
    if (!params) {
      return this.listAll();
    }

    const query = new URLSearchParams();
    if (params.search !== undefined && params.search !== "") {
      query.append("search", params.search);
    }
    if (params.content_types) {
      for (const ct of params.content_types) {
        query.append("content_types[]", ct);
      }
    }
    if (params.statuses) {
      for (const status of params.statuses) {
        query.append("statuses[]", status);
      }
    }
    if (params.channel_ids) {
      for (const channelId of params.channel_ids) {
        query.append("channel_ids[]", channelId);
      }
    }
    if (params.parent_id !== undefined) {
      query.append(
        "parent_id",
        params.parent_id === null ? "null" : params.parent_id,
      );
    }

    const qs = query.toString();
    if (!qs) {
      return this.listAll();
    }

    return this.transport.requestData<KnowledgeSource[]>(
      `/knowledge-sources?${qs}`,
    );
  }

  async get(id: string, force = false): Promise<KnowledgeSource> {
    if (!force) {
      const cached = this.find(id);
      if (cached) return cached;
    }
    const item = await this.transport.requestData<KnowledgeSource>(
      `/knowledge-sources/${id}`,
    );
    this.setItem(item);
    this.bump();
    return item;
  }

  async create(data: CreateKnowledgeSourceRequest): Promise<KnowledgeSource> {
    const item = await this.transport.requestData<KnowledgeSource>(
      "/knowledge-sources",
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
    data: UpdateKnowledgeSourceRequest,
  ): Promise<KnowledgeSource> {
    const item = await this.transport.requestData<KnowledgeSource>(
      `/knowledge-sources/${id}`,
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
    await this.transport.request<void>(`/knowledge-sources/${id}`, {
      method: "DELETE",
    });

    // Backend deletes children recursively; mirror that in the local cache
    const toRemove = new Set<string>([id]);
    let changed = true;
    while (changed) {
      changed = false;
      for (const item of this.all()) {
        if (item.parent_id && toRemove.has(item.parent_id) && !toRemove.has(item.id)) {
          toRemove.add(item.id);
          changed = true;
        }
      }
    }
    for (const removedId of toRemove) {
      this.removeItem(removedId);
    }
    this.bump();
  }

  async syncNow(id: string): Promise<KnowledgeSource> {
    const item = await this.transport.requestData<KnowledgeSource>(
      `/knowledge-sources/${id}/sync`,
      {
        method: "POST",
      },
    );
    this.setItem(item);
    this.bump();
    return item;
  }

  async discoverWebsite(
    data: DiscoverWebsiteRequest,
  ): Promise<DiscoverWebsiteResponse> {
    return this.transport.requestData<DiscoverWebsiteResponse>(
      "/knowledge-sources/website/discover",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
    );
  }

  byContentType(contentType: KnowledgeSourceContentType): KnowledgeSource[] {
    return this.all().filter((item) => item.content_type === contentType);
  }

  published(): KnowledgeSource[] {
    return this.all().filter((item) => item.status === "Published");
  }
}
