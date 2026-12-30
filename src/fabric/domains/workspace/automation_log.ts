// DO NOT EDIT — auto-generated

export type AutomationLogStatus = "Completed" | "Failed";

export type AutomationLogPayloadType = "Http";

export interface AutomationLogHttpPayload {
  status_code?: number | null;
  request_body?: string | null;
  response_body?: string | null;
}

export type AutomationLogPayload = { payload_type: "Http"; payload: AutomationLogHttpPayload };

export type AutomationLogAction = {
  status: AutomationLogStatus;
  duration_ms?: number | null;
  error?: string | null;
} & AutomationLogPayload;

export interface AutomationLog {
  id: string;
  workspace_id: string;
  automation_id: string;
  is_test: boolean;
  status: AutomationLogStatus;
  duration_ms?: number | null;
  actions: AutomationLogAction[];
  error?: string | null;
  created_at: string;
}
