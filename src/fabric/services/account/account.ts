import type { Account } from "../../domains/account/account.js";

export interface GetAccountRequest {}

export interface GetAccountResponse {
  data: Account;
}

export type AccountResponse = GetAccountResponse;

export interface RefreshTokenRequest {}

export interface RefreshTokenData {
  access_token: string;
}

export interface RefreshTokenResponse {
  data: RefreshTokenData;
}

export interface RevokeTokenRequest {}

export interface RevokeTokenResponse {}

export interface AccountManagedBy {
  domain: string;
  workspace_id: string;
  workspace_name: string;
}

export interface AccountSecuritySummary {
  has_password: boolean;
  passkey_count: number;
  two_step_enabled: boolean;
  recovery_codes_remaining: number;
  managed_by: AccountManagedBy | null;
}

export interface AccountFileUploadLink {
  url: string;
  path: string;
}

export interface AccountFileDownloadLink {
  url: string;
}

export type SecurityPortalSection =
  "passkeys" | "password" | "two-factor" | "email" | "delete";

export interface AblyTokenRequest {
  keyName: string;
  ttl: number;
  timestamp: number;
  capability: string;
  clientId: string;
  nonce: string;
  mac: string;
}
