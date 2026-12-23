import { z } from "zod";
import {
  LEAD_MANAGEMENT_PRIORITIES,
  LEAD_MANAGEMENT_SOURCES,
  LEAD_STATUSES,
} from "@/features/leads/types/lead.types";
import {
  CALL_ANALYTICS_PRESETS,
  CALL_ASSIGNMENT_FILTER_OPTIONS,
  CALL_DURATION_FILTER_OPTIONS,
  CALL_FOLLOW_UP_FILTER_OPTIONS,
} from "../types/call-history.types";

const optionalIsoDateSchema = z
  .string()
  .trim()
  .refine((val) => val === "" || /^\d{4}-\d{2}-\d{2}$/.test(val), {
    message: "Enter a valid date (YYYY-MM-DD)",
  });

export const callHistoryFilterSchema = z
  .object({
    search: z.string().max(120, "Search query is too long"),
    dateFrom: optionalIsoDateSchema,
    dateTo: optionalIsoDateSchema,
    employeeId: z.string().trim(),
    outcomes: z.array(z.enum(LEAD_STATUSES)),
    duration: z.enum(CALL_DURATION_FILTER_OPTIONS),
    leadSource: z.union([z.literal("all"), z.enum(LEAD_MANAGEMENT_SOURCES)]),
    followUpRequired: z.enum(CALL_FOLLOW_UP_FILTER_OPTIONS),
    priorities: z.array(z.enum(LEAD_MANAGEMENT_PRIORITIES)),
    assignment: z.enum(CALL_ASSIGNMENT_FILTER_OPTIONS),
  })
  .refine(
    (data) => {
      if (data.dateFrom && data.dateTo) {
        return data.dateFrom <= data.dateTo;
      }
      return true;
    },
    {
      message: "Start date must be on or before end date",
      path: ["dateTo"],
    },
  );

export type CallHistoryFilterFormValues = z.infer<
  typeof callHistoryFilterSchema
>;

export const callAnalyticsRangeSchema = z
  .object({
    preset: z.enum(CALL_ANALYTICS_PRESETS),
    customFrom: optionalIsoDateSchema,
    customTo: optionalIsoDateSchema,
  })
  .refine(
    (data) => {
      if (data.preset === "custom" && data.customFrom && data.customTo) {
        return data.customFrom <= data.customTo;
      }
      return true;
    },
    {
      message: "From date must be before or equal to To date",
      path: ["customTo"],
    },
  );

