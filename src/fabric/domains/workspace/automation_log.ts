// DO NOT EDIT — auto-generated

export type AutomationLogStatus = "Completed" | "Failed";

export type AutomationLogPayloadType = "Http";

export interface AutomationLogHttpPayload {
  status_code?: number | null;
  request_body?: string | null;
  response_body?: string | null;
}

export type AutomationLogPayload = { payload_type: "Http"; payload: AutomationLogHttpPayload };

export type AutomationLog = {
  id: string;
  workspace_id: string;
  automation_id: string;
  status: AutomationLogStatus;
  duration_ms?: number | null;
  error?: string | null;
  created_at: string;
} & AutomationLogPayload;
