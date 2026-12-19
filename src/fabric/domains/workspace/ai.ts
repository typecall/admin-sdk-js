// DO NOT EDIT — auto-generated

import type { Attachment } from "../../common/attachment.js";
import type { EntityType } from "../../common/entity.js";

export type AiConversationMessageRole = "User" | "Assistant" | "ToolResult";

export type AiConversationMessageStatus =
  | "Completed"
  | "Failed"
  | "Paused"
  | "Started"
  | "Reasoning"
  | "ToolCalling"
  | "Streaming";

export type AiConversationMessageContentType = "Markdown";

export type AiConversationMessageEventType = "StatusUpdated" | "Progressed" | "Completed";

export interface AiConversation {
  id: string;
  workspace_id: string;
  participant_type: EntityType;
  participant_id: string;
  title: string;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
}

export type AiConversationMessageContent = { content_type: "Markdown"; content: AiConversationMessageMarkdown };

export interface AiConversationMessageMarkdown {
  text: string;
}

export type AiConversationMessage = {
  id: string;
  workspace_id: string;
  conversation_id: string;
  role: AiConversationMessageRole;
  status: AiConversationMessageStatus;
  attachments: Attachment[];
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
} & AiConversationMessageContent;

export interface AiConversationMessageDelta {
  workspace_id: string;
  conversation_id: string;
  message_id: string;
  content: AiConversationMessageContent;
  received_at: string;
  position: number;
}

export interface AiConversationMessageStatusUpdate {
  workspace_id: string;
  conversation_id: string;
  message_id: string;
  status: AiConversationMessageStatus;
  received_at: string;
  position: number;
}

export type AiConversationMessageEvent =
  | { event_type: "StatusUpdated"; payload: AiConversationMessageStatusUpdate }
  | { event_type: "Progressed"; payload: AiConversationMessageDelta }
  | { event_type: "Completed"; payload: AiConversationMessage };
