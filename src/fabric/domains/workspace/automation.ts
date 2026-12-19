// DO NOT EDIT — auto-generated

import type { EntityDeleted } from "../../common/entity.js";

export type AutomationTriggerEvent = "ChannelUpserted" | "CallLogCreated";

export type AutomationFilterGroupMatch = "All" | "Any";

export type AutomationFilterType =
  | "Is"
  | "IsNot"
  | "ContainsText"
  | "StartsWith"
  | "EndsWith"
  | "In"
  | "NotIn"
  | "IncludesAny"
  | "IncludesAll"
  | "ExcludesAll"
  | "IsTrue"
  | "IsFalse"
  | "IsEmpty"
  | "IsNotEmpty";

export type AutomationFilter =
  | {
    filter_type: "Is";
    filter: {
      field: string;
      value: string;
    };
  }
  | {
    filter_type: "IsNot";
    filter: {
      field: string;
      value: string;
    };
  }
  | {
    filter_type: "ContainsText";
    filter: {
      field: string;
      value: string;
    };
  }
  | {
    filter_type: "StartsWith";
    filter: {
      field: string;
      value: string;
    };
  }
  | {
    filter_type: "EndsWith";
    filter: {
      field: string;
      value: string;
    };
  }
  | {
    filter_type: "In";
    filter: {
      field: string;
      values: string[];
    };
  }
  | {
    filter_type: "NotIn";
    filter: {
      field: string;
      values: string[];
    };
  }
  | {
    filter_type: "IncludesAny";
    filter: {
      field: string;
      values: string[];
    };
  }
  | {
    filter_type: "IncludesAll";
    filter: {
      field: string;
      values: string[];
    };
  }
  | {
    filter_type: "ExcludesAll";
    filter: {
      field: string;
      values: string[];
    };
  }
  | {
    filter_type: "IsTrue";
    filter: {
      field: string;
    };
  }
  | {
    filter_type: "IsFalse";
    filter: {
      field: string;
    };
  }
  | {
    filter_type: "IsEmpty";
    filter: {
      field: string;
    };
  }
  | {
    filter_type: "IsNotEmpty";
    filter: {
      field: string;
    };
  };

export interface AutomationFilterGroup {
  match: AutomationFilterGroupMatch;
  filters: AutomationFilter[];
}

export type AutomationHttpActionMethod =
  | "Post"
  | "Put"
  | "Patch"
  | "Get"
  | "Delete";

export interface AutomationHttpAction {
  url: string;
  method: AutomationHttpActionMethod;
  headers: Record<string, string>;
}

export interface AutomationFreshdeskAction {
  integration_id: string;
}

export type AutomationActionType = "Http" | "Freshdesk";

export type AutomationAction =
  | { action_type: "Http"; action: AutomationHttpAction }
  | { action_type: "Freshdesk"; action: AutomationFreshdeskAction };

export interface Automation {
  id: string;
  workspace_id: string;
  name: string;
  description?: string | null;
  is_active: boolean;
  trigger_event: AutomationTriggerEvent;
  filter_groups: AutomationFilterGroup[];
  actions: AutomationAction[];
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
}

export type AutomationEvent =
  | { event_type: "Upserted"; payload: Automation }
  | { event_type: "Deleted"; payload: EntityDeleted };

export type AutomationEventType = "Upserted" | "Deleted";
