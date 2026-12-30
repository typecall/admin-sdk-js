import type { User } from "../../../domains/workspace/user.js";
import type {
  CreateUserRequest,
  RestoreUserAccessRequest,
  UpdateUserRequest,
  UserLookupResponse,
} from "../dto/user.js";
import { BaseResourceClient } from "./base.js";

export class UsersClient extends BaseResourceClient<User> {
  protected override extractSearchTerms(user: User): string {
    return `${user.first_name} ${user.last_name} ${user.display_name ?? ""} ${user.email} ${user.extension ?? ""}`.toLowerCase();
  }

  async listAll(force = false): Promise<User[]> {
    if (this.isLoaded && !force) {
      return this.all();
    }
    const users = await this.transport.requestData<User[]>("/users");
    this.setAll(users);
    return users;
  }

  async load(force = false): Promise<User[]> {
    return this.listAll(force);
  }

  async get(id: string, force = false): Promise<User> {
    if (!force) {
      const cached = this.find(id);
      if (cached) return cached;
    }
    const user = await this.transport.requestData<User>(`/users/${id}`);
    this.setItem(user);
    this.bump();
    return user;
  }

  async lookup(email: string): Promise<UserLookupResponse> {
    const query = new URLSearchParams({ email }).toString();
    return this.transport.requestData<UserLookupResponse>(
      `/users/lookup?${query}`,
    );
  }

  async create(data: CreateUserRequest): Promise<User> {
    const user = await this.transport.requestData<User>("/users", {
      method: "POST",
      body: JSON.stringify(data),
    });
    this.setItem(user);
    this.bump();
    return user;
  }

  async update(id: string, data: UpdateUserRequest): Promise<User> {
    const user = await this.transport.requestData<User>(`/users/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
    this.setItem(user);
    this.bump();
    return user;
  }

  /**
   * Temporary bridge: pulls authoritative account identity & preferences from
   * uc-account-rs and fans out across all workspaces for the caller on this shard.
   * Remove once AccountEvent::Upserted pubsub is in place.
   */
  async syncMe(): Promise<User> {
    const user = await this.transport.requestData<User>("/users/me/sync", {
      method: "POST",
    });
    this.setItem(user);
    this.bump();
    return user;
  }

  async delete(id: string): Promise<void> {
    await this.transport.request<void>(`/users/${id}`, { method: "DELETE" });
    this.removeItem(id);
    this.bump();
  }

  async removeAccess(id: string): Promise<User> {
    const user = await this.transport.requestData<User>(
      `/users/${id}/remove-access`,
      { method: "POST" },
    );
    this.setItem(user);
    this.bump();
    return user;
  }

  async restoreAccess(
    id: string,
    data: RestoreUserAccessRequest,
  ): Promise<User> {
    const user = await this.transport.requestData<User>(
      `/users/${id}/restore-access`,
      {
        method: "POST",
        body: JSON.stringify(data),
      },
    );
    this.setItem(user);
    this.bump();
    return user;
  }

  async sendPasswordReset(id: string): Promise<void> {
    await this.transport.request<void>(`/users/${id}/password-reset`, {
      method: "POST",
    });
  }

  async revokeSessions(id: string): Promise<void> {
    await this.transport.request<void>(`/users/${id}/revoke-sessions`, {
      method: "POST",
    });
  }

  async resetMfa(id: string): Promise<void> {
    await this.transport.request<void>(`/users/${id}/reset-mfa`, {
      method: "POST",
    });
  }

  async suspend(id: string): Promise<User> {
    const user = await this.transport.requestData<User>(
      `/users/${id}/suspend`,
      { method: "POST" },
    );
    this.setItem(user);
    this.bump();
    return user;
  }

  async unsuspend(id: string): Promise<User> {
    const user = await this.transport.requestData<User>(
      `/users/${id}/unsuspend`,
      { method: "POST" },
    );
    this.setItem(user);
    this.bump();
    return user;
  }

  async deleteManagedAccount(id: string): Promise<void> {
    await this.transport.request<void>(`/users/${id}/account`, {
      method: "DELETE",
    });
    this.removeItem(id);
    this.bump();
  }
}
