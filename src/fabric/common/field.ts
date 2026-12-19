// DO NOT EDIT — auto-generated

export type FieldType =
  | "Date"
  | "Email"
  | "Number"
  | "PhoneNumber"
  | "Text"
  | "Url";

export interface Field {
  field_type: FieldType;
  label: string;
  value?: string | null;
}
