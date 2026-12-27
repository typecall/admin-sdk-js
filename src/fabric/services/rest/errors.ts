import type { EntityType } from "../../common/entity.js";
import type { SubscriptionSeatQuotePreview } from "./dto/subscription.js";

export type ConflictType = "InUse" | "SoleOwner" | "SeatAvailabilityChanged";

export interface EntityReference {
  entity_type: EntityType;
  entity_id: string;
}

export interface InUseConflict {
  references: EntityReference[];
}

export type SoleOwnerConflict = Record<string, never>;

export interface SeatAvailabilityChangedConflict {
  quote: SubscriptionSeatQuotePreview;
}

export type ConflictReason =
  | {
      conflict_type: "InUse";
      conflict: InUseConflict;
    }
  | {
      conflict_type: "SoleOwner";
      conflict: SoleOwnerConflict;
    }
  | {
      conflict_type: "SeatAvailabilityChanged";
      conflict: SeatAvailabilityChangedConflict;
    };

export type BillingErrorCode =
  "PAYMENT_METHOD_REQUIRED" | "BILLING_UPDATE_FAILED" | "SEAT_LIMIT_REACHED";

const BILLING_ERROR_CODES = new Set<string>([
  "PAYMENT_METHOD_REQUIRED",
  "BILLING_UPDATE_FAILED",
  "SEAT_LIMIT_REACHED",
]);

export class RestError extends Error {
  readonly status: number;
  readonly statusText: string;
  readonly body?: string;

  constructor(status: number, statusText: string, body?: string) {
    super(`HTTP ${status} ${statusText}: ${body ?? ""}`);
    this.name = "RestError";
    this.status = status;
    this.statusText = statusText;
    this.body = body;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class NotFoundError extends RestError {
  constructor(statusText: string = "Not Found", body?: string) {
    super(404, statusText, body);
    this.name = "NotFoundError";
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class ConflictError extends RestError {
  readonly reason?: ConflictReason;

  constructor(
    statusText: string = "Conflict",
    body?: string,
    reason?: ConflictReason,
  ) {
    super(409, statusText, body);
    this.name = "ConflictError";
    this.reason = reason ?? parseConflictReason(body);
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class BillingError extends RestError {
  readonly code: BillingErrorCode;
  readonly detail?: string;

  constructor(
    status: number,
    code: BillingErrorCode,
    statusText: string = "Payment Required",
    body?: string,
    detail?: string,
  ) {
    super(status, statusText, body);
    this.name = "BillingError";
    this.code = code;
    this.detail = detail;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export function parseBillingError(
  body?: string,
): { code: BillingErrorCode; message?: string } | undefined {
  if (!body) return undefined;
  try {
    const parsed = JSON.parse(body) as {
      code?: unknown;
      message?: unknown;
    };
    if (
      parsed &&
      typeof parsed.code === "string" &&
      BILLING_ERROR_CODES.has(parsed.code)
    ) {
      return {
        code: parsed.code as BillingErrorCode,
        message:
          typeof parsed.message === "string" ? parsed.message : undefined,
      };
    }
  } catch {
    // Non-JSON or unrecognized billing error body
  }
  return undefined;
}

export function isBillingError(error: unknown): error is BillingError {
  if (error instanceof BillingError) {
    return true;
  }
  if (
    typeof error === "object" &&
    error !== null &&
    typeof (error as { code?: unknown }).code === "string" &&
    BILLING_ERROR_CODES.has((error as { code: string }).code)
  ) {
    return true;
  }
  return false;
}

export function parseConflictReason(body?: string): ConflictReason | undefined {
  if (!body) return undefined;
  try {
    const parsed = JSON.parse(body) as {
      conflict_type?: unknown;
      conflict?: unknown;
    };
    if (
      parsed &&
      parsed.conflict_type === "InUse" &&
      parsed.conflict &&
      typeof parsed.conflict === "object" &&
      Array.isArray((parsed.conflict as { references?: unknown }).references)
    ) {
      return parsed as ConflictReason;
    }
    if (
      parsed &&
      parsed.conflict_type === "SoleOwner" &&
      parsed.conflict &&
      typeof parsed.conflict === "object"
    ) {
      return parsed as ConflictReason;
    }
    if (
      parsed &&
      parsed.conflict_type === "SeatAvailabilityChanged" &&
      parsed.conflict &&
      typeof parsed.conflict === "object" &&
      typeof (parsed.conflict as { quote?: unknown }).quote === "object" &&
      (parsed.conflict as { quote?: unknown }).quote !== null
    ) {
      return parsed as ConflictReason;
    }
  } catch {
    // Non-JSON or unrecognized conflict body
  }
  return undefined;
}

export function isNotFoundError(error: unknown): error is NotFoundError {
  if (error instanceof NotFoundError) {
    return true;
  }
  if (error instanceof RestError && error.status === 404) {
    return true;
  }
  if (
    typeof error === "object" &&
    error !== null &&
    (error as { status?: number }).status === 404
  ) {
    return true;
  }
  return false;
}

export function isConflictError(error: unknown): error is ConflictError {
  if (error instanceof ConflictError) {
    return true;
  }
  if (error instanceof RestError && error.status === 409) {
    return true;
  }
  if (
    typeof error === "object" &&
    error !== null &&
    (error as { status?: number }).status === 409
  ) {
    return true;
  }
  return false;
}
