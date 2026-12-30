import type { EntityType } from "../../../common/entity.js";
import type { FileDownloadLink, FileUploadLink } from "../dto/file.js";
import { BaseResourceClient } from "./base.js";

export type UploadEntityType = EntityType | (string & {});

export class FilesClient extends BaseResourceClient {
  getDownloadLink(path: string): Promise<FileDownloadLink> {
    const params = new URLSearchParams({ path });
    return this.transport.requestData<FileDownloadLink>(
      `/files/link/download?${params.toString()}`,
    );
  }

  private normalizeCategory(category: string): string {
    const lower = category.toLowerCase();
    if (lower === "track") return "Track";
    if (lower === "avatar") return "Avatar";
    if (lower === "attachment") return "Attachment";
    if (lower === "knowledgedocument" || lower === "knowledge_document") {
      return "KnowledgeDocument";
    }
    return category;
  }

  getUploadLink(
    category: string = "Track",
    entityId?: string,
    extension?: string,
    entityType?: UploadEntityType,
  ): Promise<FileUploadLink> {
    const formattedCategory = this.normalizeCategory(category);
    const defaultEntityType =
      formattedCategory === "Track"
        ? "WorkspacePrompt"
        : formattedCategory === "KnowledgeDocument"
          ? "WorkspaceKnowledgeSource"
          : "WorkspaceUser";
    const finalEntityType = entityType || defaultEntityType;

    const params = new URLSearchParams({
      category: formattedCategory,
      entity_type: finalEntityType,
    });
    if (entityId) params.append("entity_id", entityId);
    if (extension) params.append("extension", extension);
    return this.transport.requestData<FileUploadLink>(
      `/files/link/upload?${params.toString()}`,
    );
  }

  async uploadToS3(data: Blob | ArrayBuffer, url: string): Promise<void> {
    const response = await fetch(url, {
      method: "PUT",
      body: data,
    });
    if (!response.ok) {
      throw new Error(`S3 Upload failed: ${response.statusText}`);
    }
  }

  async uploadBlob(
    blob: Blob,
    entityId?: string,
    category = "Track",
    extension = "wav",
    entityType: UploadEntityType = "WorkspacePrompt",
  ): Promise<string> {
    const { url, path } = await this.getUploadLink(
      category,
      entityId,
      extension,
      entityType,
    );
    await this.uploadToS3(blob, url);
    return path;
  }

  async uploadTrack(
    file: { name: string } & Blob,
    entityId?: string,
    entityType: UploadEntityType = "WorkspacePrompt",
  ): Promise<{ path: string; name: string }> {
    const extension = file.name.split(".").pop()?.toLowerCase() || "wav";
    const { url, path } = await this.getUploadLink(
      "Track",
      entityId,
      extension,
      entityType,
    );
    await this.uploadToS3(file, url);
    return { path, name: file.name };
  }

  async uploadKnowledgeDocument(
    file: { name: string } & Blob,
    entityId?: string,
    entityType: UploadEntityType = "WorkspaceKnowledgeSource",
  ): Promise<{ path: string; name: string }> {
    const extension = file.name.split(".").pop()?.toLowerCase() || "pdf";
    const { url, path } = await this.getUploadLink(
      "KnowledgeDocument",
      entityId,
      extension,
      entityType,
    );
    await this.uploadToS3(file, url);
    return { path, name: file.name };
  }
}
