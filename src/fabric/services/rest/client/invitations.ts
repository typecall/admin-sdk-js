import type { Invitation } from "../../../domains/account/invitation.js";
import type {
  AcceptInvitationResponse,
  CreateInvitationRequest,
} from "../dto/invitation.js";
import { BaseResourceClient } from "./base.js";

export class InvitationsClient extends BaseResourceClient<Invitation> {
  protected override extractSearchTerms(item: Invitation): string {
    return `${item.first_name ?? ""} ${item.last_name ?? ""} ${item.email} ${item.extension ?? ""}`.toLowerCase();
  }

  async listAll(force = false): Promise<Invitation[]> {
    if (this.isLoaded && !force) {
      return this.all();
    }
    const items =
      await this.transport.requestData<Invitation[]>("/invitations");
    this.setAll(items);
    return items;
  }

  async load(force = false): Promise<Invitation[]> {
    return this.listAll(force);
  }

  async create(data: CreateInvitationRequest): Promise<Invitation> {
    const invitation = await this.transport.requestData<Invitation>(
      "/invitations",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
    );
    this.setItem(invitation);
    this.bump();
    return invitation;
  }

  async resend(id: string): Promise<Invitation> {
    const invitation = await this.transport.requestData<Invitation>(
      `/invitations/${id}/resend`,
      { method: "POST" },
    );
    this.setItem(invitation);
    this.bump();
    return invitation;
  }

  async cancel(id: string): Promise<void> {
    await this.transport.request<void>(`/invitations/${id}`, {
      method: "DELETE",
    });
    this.removeItem(id);
    this.bump();
  }

  async delete(id: string): Promise<void> {
    return this.cancel(id);
  }

  async accept(id: string): Promise<AcceptInvitationResponse> {
    return this.transport.requestData<AcceptInvitationResponse>(
      `/invitations/${id}/accept`,
      { method: "POST" },
    );
  }
}
