import { z } from "zod";
import { FOLLOW_UP_PRIORITIES } from "@/features/leads/types/lead.types";
import { isPastDate, isPastDateTime } from "@/features/leads/utils/lead-helpers";
import {
  FOLLOW_UP_COMPUTED_STATUSES,
  FOLLOW_UP_DUE_BUCKETS,
} from "../types/follow-up.types";

const optionalIsoDateSchema = z
  .string()
  .trim()
  .refine((val) => val === "" || /^\d{4}-\d{2}-\d{2}$/.test(val), {
    message: "Enter a valid date (YYYY-MM-DD)",
  });

export function createFollowUpManagementSchema(options: {
  readonly enforceFutureDateTime: boolean;
}) {
  return z
    .object({
      leadId: z.string().trim().min(1, "Select an existing lead"),
      customerName: z.string().trim(),
      companyName: z.string().trim(),
      phoneNumber: z.string().trim(),
      employeeId: z.string().trim().min(1, "Select an assigned employee"),
      followUpDate: z
        .string()
        .trim()
        .regex(/^\d{4}-\d{2}-\d{2}$/, "Select a valid follow-up date"),
      followUpTime: z
        .string()
        .trim()
        .regex(/^\d{2}:\d{2}$/, "Select a valid follow-up time"),
      priority: z.enum(FOLLOW_UP_PRIORITIES),
      title: z
        .string()
        .trim()
        .min(3, "Follow-up reason must be at least 3 characters")
        .max(120, "Follow-up reason is too long"),
      notes: z.string().trim().max(400, "Notes must be 400 characters or fewer"),
    })
    .superRefine((values, ctx) => {
      if (!options.enforceFutureDateTime) {
        return;
      }

      if (values.followUpDate && isPastDate(values.followUpDate)) {
        ctx.addIssue({
          code: "custom",
          path: ["followUpDate"],
          message: "Follow-up date cannot be in the past",
        });
      } else if (
        values.followUpDate &&
        values.followUpTime &&
        isPastDateTime(values.followUpDate, values.followUpTime)
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["followUpTime"],
          message: "Follow-up time must be in the future",
        });
      }
    });
}

export type FollowUpManagementFormValues = z.infer<
  ReturnType<typeof createFollowUpManagementSchema>
>;

export const followUpFilterSchema = z
  .object({
    search: z.string().max(120),
    employeeId: z.string().trim(),
    dateFrom: optionalIsoDateSchema,
    dateTo: optionalIsoDateSchema,
    priorities: z.array(z.enum(FOLLOW_UP_PRIORITIES)),
    statuses: z.array(z.enum(FOLLOW_UP_COMPUTED_STATUSES)),
    dueBuckets: z.array(z.enum(FOLLOW_UP_DUE_BUCKETS)),
  })
  .refine(
    (data) => {
      if (data.dateFrom && data.dateTo) {
        return data.dateFrom <= data.dateTo;
      }
      return true;
    },
    {
      message: "From date must be on or before To date",
      path: ["dateTo"],
    },
  );

