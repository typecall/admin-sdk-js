import type {
  WorkspaceBillingProfile,
  UpdateWorkspaceRequest,
  CreateWorkspaceRequest,
  WorkspaceJoinResult,
} from "../dto/workspace.js";
import { BaseResourceClient } from "./base.js";

export class WorkspaceClient extends BaseResourceClient {
  private cachedProfile: WorkspaceBillingProfile | null = null;

  override get loaded(): boolean {
    return this.cachedProfile !== null;
  }

  async get(force = false): Promise<WorkspaceBillingProfile> {
    if (this.cachedProfile && !force) {
      return this.cachedProfile;
    }
    const profile =
      await this.transport.requestData<WorkspaceBillingProfile>("/workspace");
    this.cachedProfile = profile;
    this.bump();
    return profile;
  }

  async load(force = false): Promise<WorkspaceBillingProfile> {
    return this.get(force);
  }

  current(): WorkspaceBillingProfile | null {
    return this.cachedProfile;
  }

  async create(data: CreateWorkspaceRequest): Promise<WorkspaceBillingProfile> {
    const profile = await this.transport.requestData<WorkspaceBillingProfile>(
      "/workspace",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
    );
    this.cachedProfile = profile;
    this.bump();
    return profile;
  }

  async update(data: UpdateWorkspaceRequest): Promise<WorkspaceBillingProfile> {
    const profile = await this.transport.requestData<WorkspaceBillingProfile>(
      "/workspace",
      {
        method: "PATCH",
        body: JSON.stringify(data),
      },
    );
    this.cachedProfile = profile;
    this.bump();
    return profile;
  }

  async transferOwnership(userId: string): Promise<void> {
    await this.transport.request<void>("/workspace/transfer-ownership", {
      method: "POST",
      body: JSON.stringify({ user_id: userId }),
    });
  }

  async leave(): Promise<void> {
    await this.transport.request<void>("/workspace/leave", {
      method: "POST",
    });
    this.clearCache();
  }

  async join(): Promise<WorkspaceJoinResult> {
    return this.transport.requestData<WorkspaceJoinResult>("/workspace/join", {
      method: "POST",
    });
  }

  override clearCache(): void {
    super.clearCache();
    this.cachedProfile = null;
  }
}
