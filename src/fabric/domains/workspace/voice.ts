// DO NOT EDIT — auto-generated

import type { EntityDeleted } from "../../common/entity.js";
import type { Gender } from "../../common/gender.js";
import type { LanguageCode } from "../../common/language.js";

export type VoiceProvider =
  | "Aws"
  | "Azure"
  | "Deepgram"
  | "ElevenLabs"
  | "Google"
  | "SmallestAi";

export type VoiceScope = "Tts" | "VoiceAgent";

export interface Voice {
  id: string;
  workspace_id: string;
  name: string;
  language_code: LanguageCode;
  gender: Gender;
  scope: VoiceScope;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
}

export type VoiceEvent =
  | { event_type: "Upserted"; payload: Voice }
  | { event_type: "Deleted"; payload: EntityDeleted };

export type VoiceEventType = "Upserted" | "Deleted";
