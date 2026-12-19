// DO NOT EDIT — auto-generated

import type { Country } from "../../common/country.js";
import type { E164 } from "../../common/e164.js";
import type { EntityDeleted } from "../../common/entity.js";
import type { LanguageCode } from "../../common/language.js";
import type { Money } from "../../common/money.js";

export type PhoneNumberCapability = "Voice" | "Sms" | "Mms";

export type NumberMappingType = "Channel" | "User" | "Extension" | "Continue";

export type NumberMappingData =
  | {
    user_id?: string | null;
    channel_id: string;
  }
  | {
    extension_start: string;
    extension_end: string;
  }
  | {
    user_id: string;
  };

export interface NumberMapping {
  cid_start: string;
  cid_end?: string | null;
  mapping_type: NumberMappingType;
  data?: NumberMappingData | null;
}

export interface AssignedNumberGroup {
  label: string;
  mappings: NumberMapping[];
  language_code?: LanguageCode | null;
  routing_tag_id?: string | null;
  next?: string | null;
}

export interface DigitOption {
  name: string;
  number: string;
  next?: string | null;
}

export interface RoutingTagCase {
  routing_tag_id: string;
  next?: string | null;
}

export type MatchStrategy = "All" | "Any";

export type ConditionField = "From" | "To";

export type ConditionOperator = "Equal" | "NotEqual" | "Regex" | "NotRegex";

export interface Condition {
  field: ConditionField;
  operator: ConditionOperator;
  value: string;
}

export interface ConditionCase {
  id: string;
  next?: string | null;
  label?: string | null;
  strategy: MatchStrategy;
  conditions: Condition[];
  language_code?: LanguageCode | null;
  routing_tag_id?: string | null;
}

export type CallbackEntityType = "Channel" | "User";

export type FlowNode =
  | {
    payload_type: "CallStart";
    payload: {
      id: string;
      next?: string | null;
    };
  }
  | {
    payload_type: "ConnectToChannel";
    payload: {
      id: string;
      next?: string | null;
      channel_id: string;
      connect_to_specific_user: boolean;
      user_id?: string | null;
    };
  }
  | {
    payload_type: "ConnectToUser";
    payload: {
      id: string;
      next?: string | null;
      user_id: string;
      ring_duration_ms?: number | null;
      override_ring_duration: boolean;
    };
  }
  | {
    payload_type: "PlayPrompt";
    payload: {
      id: string;
      next?: string | null;
      prompt_id: string;
    };
  }
  | {
    payload_type: "RequestInput";
    payload: {
      id: string;
      digits: DigitOption[];
      timeout_ms: number;
      max_iterations: number;
      options_prompt_id: string;
      invalid_prompt_id: string;
      timeout_prompt_id?: string | null;
      treat_timeout_as_invalid: boolean;
      max_iterations_prompt_id?: string | null;
      next_timeout?: string | null;
      next_max_iterations?: string | null;
    };
  }
  | {
    payload_type: "CheckBusinessHours";
    payload: {
      id: string;
      business_hours_id: string;
      next_open?: string | null;
      next_closed?: string | null;
      next?: string | null;
    };
  }
  | {
    payload_type: "ConnectToAssignedNumbers";
    payload: {
      id: string;
      next?: string | null;
      groups: AssignedNumberGroup[];
    };
  }
  | {
    payload_type: "MatchRoutingTag";
    payload: {
      id: string;
      next?: string | null;
      cases: RoutingTagCase[];
    };
  }
  | {
    payload_type: "MatchCondition";
    payload: {
      id: string;
      next?: string | null;
      cases: ConditionCase[];
    };
  }
  | {
    payload_type: "SetReportingTags";
    payload: {
      id: string;
      next?: string | null;
      replace_existing: boolean;
      reporting_tag_ids: string[];
    };
  }
  | {
    payload_type: "JumpTo";
    payload: {
      id: string;
      next?: string | null;
      target_node_id: string;
      max_iterations: number;
    };
  }
  | {
    payload_type: "RequestCallback";
    payload: {
      id: string;
      entity_id: string;
      prompt_id: string;
      entity_type: CallbackEntityType;
    };
  };

export interface PhoneNumber {
  id: string;
  workspace_id: string;
  name: string;
  country: Country;
  range_start: E164;
  range_end: E164;
  channels?: number | null;
  incoming_rate?: Money | null;
  capabilities: PhoneNumberCapability[];
  sip_trunk_id: string;
  range_exclusions: string[];
  incoming_call_flow_graph: Record<string, FlowNode>;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
}

export type PhoneNumberEvent =
  | { event_type: "Upserted"; payload: PhoneNumber }
  | { event_type: "Deleted"; payload: EntityDeleted };

export type PhoneNumberEventType = "Upserted" | "Deleted";
