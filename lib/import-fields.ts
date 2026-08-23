export type ImportFieldKey =
  | "fullName"
  | "nicNo"
  | "dob"
  | "phone"
  | "pickupLocation"
  | "notes"
  | "rootGroupLabel"
  | "relationLabel";

export const IMPORT_FIELDS: { key: ImportFieldKey; label: string; required: boolean; aliases: string[] }[] = [
  { key: "fullName", label: "Full name", required: true, aliases: ["name", "full name", "fullname", "member name"] },
  { key: "nicNo", label: "NIC No.", required: false, aliases: ["nic", "nic no", "nic number", "id number"] },
  { key: "dob", label: "Date of birth", required: false, aliases: ["dob", "date of birth", "birthday", "birth date"] },
  { key: "phone", label: "Phone", required: false, aliases: ["phone", "mobile", "contact", "phone number"] },
  {
    key: "pickupLocation",
    label: "Pickup location",
    required: false,
    aliases: ["pickup", "pickup location", "pickup point"],
  },
  { key: "notes", label: "Notes", required: false, aliases: ["notes", "remarks", "comment"] },
  {
    key: "rootGroupLabel",
    label: "Root group (e.g. Family name)",
    required: false,
    aliases: ["family", "family name", "team", "department", "group"],
  },
  {
    key: "relationLabel",
    label: "Relation label",
    required: false,
    aliases: ["relation", "relationship", "role"],
  },
];

function normalize(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function suggestColumnMapping(headers: string[]): Partial<Record<ImportFieldKey, string>> {
  const mapping: Partial<Record<ImportFieldKey, string>> = {};
  for (const field of IMPORT_FIELDS) {
    const candidates = [field.label, ...field.aliases].map(normalize);
    const match = headers.find((h) => candidates.includes(normalize(h)));
    if (match) mapping[field.key] = match;
  }
  return mapping;
}

export type ParsedRow = Record<string, string>;

export type MappedMember = {
  rowIndex: number;
  fullName: string;
  nicNo?: string;
  dob?: string;
  phone?: string;
  pickupLocation?: string;
  notes?: string;
  rootGroupLabel?: string;
  relationLabel?: string;
};

export function applyMapping(
  rows: ParsedRow[],
  mapping: Partial<Record<ImportFieldKey, string>>,
): MappedMember[] {
  return rows.map((row, rowIndex) => {
    const get = (key: ImportFieldKey) => {
      const header = mapping[key];
      return header ? (row[header] ?? "").trim() : "";
    };
    return {
      rowIndex,
      fullName: get("fullName"),
      nicNo: get("nicNo") || undefined,
      dob: get("dob") || undefined,
      phone: get("phone") || undefined,
      pickupLocation: get("pickupLocation") || undefined,
      notes: get("notes") || undefined,
      rootGroupLabel: get("rootGroupLabel") || undefined,
      relationLabel: get("relationLabel") || undefined,
    };
  });
}
