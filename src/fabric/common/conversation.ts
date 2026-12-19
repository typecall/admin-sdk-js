// DO NOT EDIT — auto-generated

import type { Handle } from "./handle.js";

export type ConversationUserRole = "Admin" | "Member" | "Guest";

export interface ConversationTypingStarted {
  conversation_id: string;
  thread_handle?: Handle | null;
  participant_handle: Handle;
}

export interface ConversationTypingStopped {
  conversation_id: string;
  thread_handle?: Handle | null;
  participant_handle: Handle;
}

export type ConversationEvent =
  | { event_type: "TypingStarted"; payload: ConversationTypingStarted }
  | { event_type: "TypingStopped"; payload: ConversationTypingStopped };

export type ConversationEventType = "TypingStarted" | "TypingStopped";
