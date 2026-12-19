// DO NOT EDIT — auto-generated

export interface AttachmentFile {
  path: string;
  filename: string;
  mime_type: string;
  size_bytes: number;
}

export type Attachment = {
  id: string;
} & AttachmentContent;

export type AttachmentContent =
  | { attachment_type: "Image"; attachment: AttachmentImage }
  | { attachment_type: "Video"; attachment: AttachmentVideo }
  | { attachment_type: "Gif"; attachment: AttachmentGif }
  | { attachment_type: "Audio"; attachment: AttachmentAudio }
  | { attachment_type: "Voice"; attachment: AttachmentVoice }
  | { attachment_type: "Document"; attachment: AttachmentDocument }
  | { attachment_type: "Sticker"; attachment: AttachmentSticker }
  | { attachment_type: "Location"; attachment: AttachmentLocation };

export type AttachmentType =
  | "Image"
  | "Video"
  | "Gif"
  | "Audio"
  | "Voice"
  | "Document"
  | "Sticker"
  | "Location";

export interface AttachmentImage {
  file: AttachmentFile;
  width?: number | null;
  height?: number | null;
  thumbnail_path?: string | null;
  image_hash?: string | null;
  alt_text?: string | null;
}

export interface AttachmentVideo {
  file: AttachmentFile;
  width?: number | null;
  height?: number | null;
  duration_ms?: number | null;
  thumbnail_path?: string | null;
  thumbnail_hash?: string | null;
}

export interface AttachmentGif {
  file: AttachmentFile;
  width?: number | null;
  height?: number | null;
  thumbnail_path?: string | null;
  image_hash?: string | null;
}

export interface AttachmentAudio {
  file: AttachmentFile;
  duration_ms?: number | null;
  title?: string | null;
}

export interface AttachmentVoice {
  file: AttachmentFile;
  duration_ms?: number | null;
  waveform: number[];
}

export interface AttachmentDocument {
  file: AttachmentFile;
  thumbnail_path?: string | null;
  thumbnail_hash?: string | null;
}

export interface AttachmentSticker {
  file: AttachmentFile;
  width?: number | null;
  height?: number | null;
  image_hash?: string | null;
  is_animated: boolean;
}

export interface AttachmentLocation {
  latitude: number;
  longitude: number;
  name?: string | null;
  address?: string | null;
}
