// DO NOT EDIT — auto-generated

import type { Handle } from "../../common/handle.js";
import type { LanguageCode } from "../../common/language.js";

export interface Utterance {
  id: string;
  workspace_id: string;
  communication_id: string;
  spoken_at: string;
  speaker_handle: Handle;
  start_ms: number;
  end_ms: number;
  confidence: number;
  language_codes: LanguageCode[];
  transcript: string;
  words: UtteranceWord[];
}

export interface UtteranceWord {
  word: string;
  start_ms: number;
  end_ms: number;
  confidence?: number | null;
  punctuated_word?: string | null;
}
