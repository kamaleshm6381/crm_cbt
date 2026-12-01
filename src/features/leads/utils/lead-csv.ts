import { formatDate } from "@/lib/formatters";
import { downloadCsvFile, escapeCsvCell } from "@/lib/csv";
import { leadManagementFormSchema } from "../schemas/lead.schema";
import {
  LEAD_MANAGEMENT_PRIORITIES,
  LEAD_MANAGEMENT_SOURCES,
  type LeadEmployee,
  type LeadManagementPriority,
  type LeadManagementSource,
  type LeadRecord,
} from "../types/lead.types";
import {
  findDuplicateLeads,
  formatLeadLocation,
  getEmployeeById,
} from "./lead-helpers";

export { downloadCsvFile };

function getExportScheduleLabel(lead: LeadRecord): string {
  if (lead.status === "MEETING_SCHEDULED" && lead.nextMeetingAt) {
    return `Meeting · ${formatDate(lead.nextMeetingAt, "yyyy-MM-dd HH:mm")}`;
  }
  if (lead.status === "FOLLOW_UP" && lead.nextFollowUpAt) {
    return `Follow-up · ${formatDate(lead.nextFollowUpAt, "yyyy-MM-dd HH:mm")}`;
  }
  if (lead.nextMeetingAt) {
    return `Meeting · ${formatDate(lead.nextMeetingAt, "yyyy-MM-dd HH:mm")}`;
  }
  if (lead.nextFollowUpAt) {
    return `Follow-up · ${formatDate(lead.nextFollowUpAt, "yyyy-MM-dd HH:mm")}`;
  }
  return "";
}

export function buildLeadsCsv(
  leads: readonly LeadRecord[],
  employees: readonly LeadEmployee[],
): string {
  const headers = [
    "Lead ID",
    "Business Name",
    "Business Category",
    "Contact Person",
    "Phone Number",
    "Alternate Phone",
    "District",
    "Town",
    "Area",
    "Location",
    "Lead Source",
    "Required Service",
    "Priority",
    "Assigned Employee",
    "Lead Status",
    "Latest Call ID",
    "Scheduled Date & Time",
    "Last Activity",
    "Created Date",
  ];

  const rows = leads.map((lead) => {
    const employee = getEmployeeById(employees, lead.assignedEmployeeId);
    return [
      lead.id,
      lead.businessName,
      lead.businessCategory,
      lead.contactPerson,
      lead.phone,
      lead.alternatePhone ?? "",
      lead.district,
      lead.town,
      lead.area,
      formatLeadLocation(lead),
      lead.source,
      lead.requiredService,
      lead.priority,
      employee?.name ?? "Unassigned",
      lead.status,
      lead.latestCallId ?? "",
      getExportScheduleLabel(lead),
      formatDate(lead.lastActivityAt, "yyyy-MM-dd HH:mm"),
      formatDate(lead.createdAt, "yyyy-MM-dd"),
    ]
      .map(escapeCsvCell)
      .join(",");
  });

  return [headers.join(","), ...rows].join("\r\n");
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

function resolveEnum<T extends string>(
  raw: string,
  allowed: readonly T[],
  fallback: T,
): T {
  const matched = allowed.find(
    (item) => item.toLowerCase() === raw.trim().toLowerCase(),
  );
  return matched ?? fallback;
}

export interface ParsedLeadImportRow {
  readonly rowNumber: number;
  readonly businessName: string;
  readonly contactPerson: string;
  readonly phone: string;
  readonly valid: boolean;
  readonly error?: string;
  readonly duplicateWarning?: string;
  readonly data?: Omit<
    LeadRecord,
    "id" | "createdAt" | "updatedAt" | "lastActivityAt" | "status"
  >;
}

export function parseLeadsCsv(
  csvText: string,
  existingLeads: readonly LeadRecord[],
): readonly ParsedLeadImportRow[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return [];
  }

  const headerCells = parseCsvLine(lines[0] ?? "").map((h) => h.toLowerCase());

  const getIndex = (aliases: readonly string[]): number =>
    headerCells.findIndex((header) =>
      aliases.some((alias) => header.includes(alias)),
    );

  const idxBusiness = getIndex(["business name", "company", "business"]);
  const idxCategory = getIndex(["category"]);
  const idxContact = getIndex(["contact person", "contact", "name"]);
  const idxPhone = getIndex(["phone", "mobile"]);
  const idxDistrict = getIndex(["district"]);
  const idxTown = getIndex(["town", "city"]);
  const idxArea = getIndex(["area", "locality"]);
  const idxSource = getIndex(["source"]);
  const idxService = getIndex(["service", "requirement"]);
  const idxPriority = getIndex(["priority"]);

  return lines.slice(1).map((line, index) => {
    const cells = parseCsvLine(line);
    const readCell = (colIdx: number) =>
      colIdx >= 0 ? (cells[colIdx] ?? "").trim() : "";

    const businessName = readCell(idxBusiness);
    const businessCategory = readCell(idxCategory) || "General Business";
    const contactPerson = readCell(idxContact);
    const phone = readCell(idxPhone);
    const district = readCell(idxDistrict) || "Bengaluru Urban";
    const town = readCell(idxTown) || "Bengaluru";
    const area = readCell(idxArea) || "Central";
    const source: LeadManagementSource = resolveEnum(
      readCell(idxSource),
      LEAD_MANAGEMENT_SOURCES,
      "Manual Collection",
    );
    const requiredService = readCell(idxService) || "CRM Implementation";
    const priority: LeadManagementPriority = resolveEnum(
      readCell(idxPriority),
      LEAD_MANAGEMENT_PRIORITIES,
      "Medium",
    );

    const parsed = leadManagementFormSchema.safeParse({
      businessName,
      businessCategory,
      contactPerson,
      phone,
      alternatePhone: "",
      district,
      town,
      area,
      fullAddress: "",
      googleMapsUrl: "",
      websiteUrl: "",
      instagramUrl: "",
      source,
      requiredService,
      priority,
      description: "Imported via CSV",
      assignedEmployeeId: "",
    });

    if (!parsed.success) {
      return {
        rowNumber: index + 2,
        businessName: businessName || "(Missing)",
        contactPerson: contactPerson || "(Missing)",
        phone: phone || "(Missing)",
        valid: false,
        error: parsed.error.issues[0]?.message ?? "Invalid CSV row",
      };
    }

    const dupes = findDuplicateLeads(existingLeads, phone, businessName);
    const warningParts: string[] = [];
    if (dupes.phoneMatches.length > 0) {
      warningParts.push(`Phone matches ${dupes.phoneMatches[0]?.id}`);
    }
    if (dupes.businessMatches.length > 0) {
      warningParts.push(`Business matches ${dupes.businessMatches[0]?.id}`);
    }

    return {
      rowNumber: index + 2,
      businessName: parsed.data.businessName,
      contactPerson: parsed.data.contactPerson,
      phone: parsed.data.phone,
      valid: true,
      duplicateWarning:
        warningParts.length > 0 ? warningParts.join(" · ") : undefined,
      data: {
        businessName: parsed.data.businessName,
        businessCategory: parsed.data.businessCategory,
        contactPerson: parsed.data.contactPerson,
        phone: parsed.data.phone,
        district: parsed.data.district,
        town: parsed.data.town,
        area: parsed.data.area,
        source: parsed.data.source,
        requiredService: parsed.data.requiredService,
        priority: parsed.data.priority,
        description: parsed.data.description,
      },
    };
  });
}
