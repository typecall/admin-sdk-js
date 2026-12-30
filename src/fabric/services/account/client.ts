import type { Account } from "../../domains/account/account.js";
import { RestError, NotFoundError } from "../rest/errors.js";
import type {
  AblyTokenRequest,
  AccountFileDownloadLink,
  AccountFileUploadLink,
  AccountSecuritySummary,
  RefreshTokenResponse,
  SecurityPortalSection,
} from "./account.js";

export type FetchFn = (
  input: string | URL | Request,
  init?: RequestInit,
) => Promise<Response>;

export interface AccountClientConfig {
  baseUrl: string;
  accessToken: string;
  fetch?: FetchFn;
}

export class AccountClient {
  private baseUrl: string;
  private accessToken: string;
  private fetchFn: FetchFn;
  private refreshPromise: Promise<string> | null = null;

  constructor(config: AccountClientConfig) {
    this.baseUrl = config.baseUrl.replace(/\/$/, "");
    this.accessToken = config.accessToken;
    this.fetchFn = config.fetch ?? globalThis.fetch.bind(globalThis);
  }

  getBaseUrl(): string {
    return this.baseUrl;
  }

  getToken(): string {
    return this.accessToken;
  }

  async refreshToken(): Promise<string> {
    if (this.refreshPromise) {
      return this.refreshPromise;
    }
    this.refreshPromise = (async () => {
      try {
        const res = await this.fetchFn(`${this.baseUrl}/api/tokens`, {
          method: "POST",
          headers: {
            Accept: "application/json",
          },
          credentials: "include",
        });
        if (!res.ok) {
          const errorText = await res.text().catch(() => "");
          throw new Error(
            `Token refresh failed: HTTP ${res.status} ${res.statusText}: ${errorText}`,
          );
        }
        const body = (await res.json()) as RefreshTokenResponse;
        this.accessToken = body.data.access_token;
        return this.accessToken;
      } finally {
        this.refreshPromise = null;
      }
    })();
    return this.refreshPromise;
  }

  async revokeToken(): Promise<void> {
    await this.fetchFn(`${this.baseUrl}/api/tokens`, {
      method: "DELETE",
      credentials: "include",
    });
    this.accessToken = "";
  }

  private async requestData<T>(
    path: string,
    init: RequestInit = {},
  ): Promise<T> {
    const normalizedPath = path.startsWith("/") ? path : `/${path}`;
    const doFetch = (token: string) =>
      this.fetchFn(`${this.baseUrl}${normalizedPath}`, {
        ...init,
        headers: {
          Accept: "application/json",
          ...(init.body ? { "Content-Type": "application/json" } : {}),
          ...(init.headers as Record<string, string> | undefined),
          Authorization: `Bearer ${token}`,
        },
      });

    let res = await doFetch(this.accessToken);

    if (res.status === 401) {
      const newToken = await this.refreshToken();
      res = await doFetch(newToken);
    }

    if (!res.ok) {
      const errorText = await res.text().catch(() => "");
      if (res.status === 404) {
        throw new NotFoundError(res.statusText, errorText);
      }
      throw new RestError(res.status, res.statusText, errorText);
    }

    const json = (await res.json()) as { data: T };
    return json.data;
  }

  /**
   * GET /api/account
   * Fetches the currently authenticated account, workspaces, and resolved preferences.
   */
  async getAccount(): Promise<Account> {
    return this.requestData<Account>("/api/account", { method: "GET" });
  }

  /**
   * GET /api/account/security
   * Fetches read-only account security summary & domain-managed status.
   */
  async getSecuritySummary(): Promise<AccountSecuritySummary> {
    return this.requestData<AccountSecuritySummary>("/api/account/security", {
      method: "GET",
    });
  }

  /**
   * POST /api/ably/token
   * Issues a signed Ably TokenRequest scoped to all active workspaces for the authenticated account.
   */
  async getAblyToken(): Promise<AblyTokenRequest> {
    return this.requestData<AblyTokenRequest>("/api/ably/token", {
      method: "POST",
    });
  }

  /**
   * GET /api/files/link/upload
   * Issues a short-lived presigned S3 PUT URL for account-scoped avatars.
   */
  async getUploadLink(
    category: "Avatar" = "Avatar",
    extension = "png",
  ): Promise<AccountFileUploadLink> {
    const params = new URLSearchParams({
      category,
      extension: extension.replace(/^\./, "").toLowerCase(),
    });
    return this.requestData<AccountFileUploadLink>(
      `/api/files/link/upload?${params.toString()}`,
      { method: "GET" },
    );
  }

  /**
   * GET /api/files/link/download
   * Issues a short-lived presigned S3 GET URL for an account-scoped file.
   */
  async getDownloadLink(
    path: string,
    workspaceId?: string,
  ): Promise<AccountFileDownloadLink> {
    const params = new URLSearchParams({ path });
    return this.requestData<AccountFileDownloadLink>(
      `/api/files/link/download?${params.toString()}`,
      {
        method: "GET",
        headers: workspaceId ? { "X-Workspace-ID": workspaceId } : undefined,
      },
    );
  }

  /**
   * Uploads an avatar directly to account S3 via a presigned temporary upload URL.
   * Returns the S3 object path to persist via workspace `users.update(selfId, { avatar_path })`.
   */
  async uploadAvatarBlob(
    blob: Blob | ArrayBuffer,
    extension = "png",
  ): Promise<{ path: string }> {
    const { url, path } = await this.getUploadLink("Avatar", extension);
    const response = await this.fetchFn(url, {
      method: "PUT",
      body: blob,
    });
    if (!response.ok) {
      throw new Error(
        `Account avatar S3 upload failed: ${response.statusText}`,
      );
    }
    return { path };
  }

  /**
   * Builds a canonical deep-link URL to the Typecall Account Security Portal.
   */
  getSecurityPortalUrl(
    section?: SecurityPortalSection,
    returnTo?: "console" | "app",
  ): string {
    const path = section ? `/security/${section}` : "/security";
    const query = returnTo ? `?return_to=${encodeURIComponent(returnTo)}` : "";
    return `${this.baseUrl}${path}${query}`;
  }
}
