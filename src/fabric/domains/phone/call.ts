// DO NOT EDIT — auto-generated

import type {
  CallRecordingMode,
  CallStatus,
  CallTransferKind,
  CallTransferStatus,
} from "../../common/call.js";
import type { Handle } from "../../common/handle.js";
import type { Hostname } from "../../common/hostname.js";

export interface PickableCall {
  workspace_id: string;
  call_id: string;
  gateway: Hostname;
}

export interface TransferState {
  initiator: Handle;
  subject: Handle;
  target?: Handle | null;
  status: CallTransferStatus;
  kind?: CallTransferKind | null;
}

export type CallMode =
  | "OneOnOne"
  | { Transferring: TransferState }
  | "Conferencing";

export interface ActiveCallEndpoint {
  endpoint_id: string;
  status: CallStatus;
  connected_at?: string | null;
  is_muted: boolean;
  is_talking: boolean;
  is_on_hold: boolean;
  is_recording: boolean;
  latest_request_id?: string | null;
}

export interface ActiveCallParticipant {
  handle: Handle;
  endpoints: ActiveCallEndpoint[];
}

export interface ActiveCall {
  call_id: string;
  workspace_id: string;
  recording: CallRecordingMode;
  mode?: CallMode | null;
  participants: ActiveCallParticipant[];
  gateway: Hostname;
}

export type ActiveCallEvent = { event_type: "StateChanged"; payload: ActiveCall };

export type ActiveCallEventType = "StateChanged";
