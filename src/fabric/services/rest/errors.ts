import type { EntityType } from "../../common/entity.js";

export type ConflictType = "InUse" | "SoleOwner";

export interface EntityReference {
  entity_type: EntityType;
  entity_id: string;
}

export interface InUseConflict {
  references: EntityReference[];
}

export type SoleOwnerConflict = Record<string, never>;

export type ConflictReason =
  | {
      conflict_type: "InUse";
      conflict: InUseConflict;
    }
  | {
      conflict_type: "SoleOwner";
      conflict: SoleOwnerConflict;
    };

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
