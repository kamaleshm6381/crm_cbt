import { z } from "zod";
import {
  FOLLOW_UP_PRIORITIES,
  LEAD_ACTION_STATUSES,
  LEAD_MANAGEMENT_PRIORITIES,
  LEAD_MANAGEMENT_SOURCES,
  LEAD_MEETING_MODES,
} from "../types/lead.types";
import { isPastDate, isPastDateTime } from "../utils/lead-helpers";

const optionalUrlSchema = z
  .string()
  .trim()
  .refine(
    (value) => {
      if (!value) {
        return true;
      }
      try {
        const parsed = new URL(value);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "Enter a valid URL starting with http:// or https://" },
  );

const indianPhoneSchema = z
  .string()
  .trim()
  .min(10, "Enter a valid 10+ digit phone number")
  .max(18, "Phone number is too long")
  .regex(/^[+\d\s()-]+$/, "Use digits, spaces, +, -, or parentheses only");

const optionalPhoneSchema = z
  .string()
  .trim()
  .refine(
    (value) =>
      value === "" ||
      (value.length >= 10 &&
        value.length <= 18 &&
        /^[+\d\s()-]+$/.test(value)),
    { message: "Enter a valid alternate phone number" },
  );

export const leadManagementFormSchema = z.object({
  businessName: z
    .string()
    .trim()
    .min(2, "Business name must be at least 2 characters")
    .max(120, "Business name must be 120 characters or fewer"),
  businessCategory: z
    .string()
    .trim()
    .min(2, "Business category is required")
    .max(80, "Category is too long"),
  contactPerson: z
    .string()
    .trim()
    .max(100, "Contact name is too long"),
  phone: indianPhoneSchema,
  alternatePhone: optionalPhoneSchema,
  pincode: z.string().trim().max(12, "PIN code is too long").optional(),
  state: z.string().trim().max(80).optional(),
  district: z.string().trim().min(2, "District is required").max(80),
  town: z.string().trim().min(2, "Town / City is required").max(80),
  area: z.string().trim().min(2, "Area / Locality is required").max(100),
  fullAddress: z.string().trim().max(260, "Address is too long"),
  googleMapsUrl: optionalUrlSchema,
  websiteUrl: optionalUrlSchema,
  instagramUrl: optionalUrlSchema,
  source: z.enum(LEAD_MANAGEMENT_SOURCES),
  requiredService: z
    .string()
    .trim()
    .min(2, "Specify the required service")
    .max(120),
  priority: z.enum(LEAD_MANAGEMENT_PRIORITIES),
  description: z.string().trim().max(500, "Notes must be 500 characters or fewer"),
  assignedEmployeeId: z.string().trim(),
});

export type LeadManagementFormValues = z.infer<typeof leadManagementFormSchema>;

export const leadAssignmentSchema = z.object({
  employeeId: z.string().trim().min(1, "Select an employee to assign"),
  note: z.string().trim().max(240),
});

export type LeadAssignmentFormValues = z.infer<typeof leadAssignmentSchema>;

export const callActivityFormSchema = z
  .object({
    leadId: z.string().trim().min(1, "Lead reference is required"),
    calledAt: z.string().trim().min(1, "Call date and time is required"),
    employeeId: z
      .string()
      .trim()
      .min(1, "Select the employee who made the call"),
    outcome: z.enum(LEAD_ACTION_STATUSES),
    durationMinutes: z
      .string()
      .trim()
      .min(1, "Enter call duration in minutes")
      .refine(
        (value) => {
          const parsed = Number(value);
          return Number.isFinite(parsed) && parsed >= 0 && parsed <= 300;
        },
        { message: "Duration must be between 0 and 300 minutes" },
      ),
    notes: z
      .string()
      .trim()
      .min(3, "Add brief call summary notes")
      .max(500, "Notes must be 500 characters or fewer"),
    followUpDate: z.string().trim(),
    followUpTime: z.string().trim(),
    meetingDate: z.string().trim(),
    meetingTime: z.string().trim(),
    meetingMode: z.enum(LEAD_MEETING_MODES),
    meetingLocation: z.string().trim().max(140, "Location is too long"),
    futureContactDate: z.string().trim(),
    futurePeriodLabel: z.string().trim().max(80, "Time period note is too long"),
  })
  .superRefine((values, ctx) => {
    if (values.outcome === "FOLLOW_UP") {
      if (!values.followUpDate) {
        ctx.addIssue({
          code: "custom",
          path: ["followUpDate"],
          message: "Follow-up date is required",
        });
      } else if (isPastDate(values.followUpDate)) {
        ctx.addIssue({
          code: "custom",
          path: ["followUpDate"],
          message: "Follow-up date cannot be in the past",
        });
      }

      if (!values.followUpTime) {
        ctx.addIssue({
          code: "custom",
          path: ["followUpTime"],
          message: "Follow-up time is required",
        });
      } else if (
        values.followUpDate &&
        !isPastDate(values.followUpDate) &&
        isPastDateTime(values.followUpDate, values.followUpTime)
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["followUpTime"],
          message: "Follow-up time must be in the future",
        });
      }
    }

    if (values.outcome === "MEETING_SCHEDULED") {
      if (!values.meetingDate) {
        ctx.addIssue({
          code: "custom",
          path: ["meetingDate"],
          message: "Meeting date is required",
        });
      } else if (isPastDate(values.meetingDate)) {
        ctx.addIssue({
          code: "custom",
          path: ["meetingDate"],
          message: "Meeting date cannot be in the past",
        });
      }

      if (!values.meetingTime) {
        ctx.addIssue({
          code: "custom",
          path: ["meetingTime"],
          message: "Meeting time is required",
        });
      } else if (
        values.meetingDate &&
        !isPastDate(values.meetingDate) &&
        isPastDateTime(values.meetingDate, values.meetingTime)
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["meetingTime"],
          message: "Meeting time must be in the future",
        });
      }

      if (!values.meetingLocation) {
        ctx.addIssue({
          code: "custom",
          path: ["meetingLocation"],
          message:
            values.meetingMode === "IN_PERSON"
              ? "Enter visit venue or client office address"
              : "Enter meeting link or platform (Google Meet / Zoom)",
        });
      }
    }

    if (values.outcome === "IN_FUTURE" && values.futureContactDate) {
      if (isPastDate(values.futureContactDate)) {
        ctx.addIssue({
          code: "custom",
          path: ["futureContactDate"],
          message: "Future date cannot be in the past",
        });
      }
    }
  });

export type CallActivityFormValues = z.infer<typeof callActivityFormSchema>;

export const changeStatusFormSchema = z
  .object({
    leadId: z.string().trim().min(1, "Lead reference is required"),
    status: z.enum(LEAD_ACTION_STATUSES),
    followUpDate: z.string().trim(),
    followUpTime: z.string().trim(),
    meetingDate: z.string().trim(),
    meetingTime: z.string().trim(),
    meetingMode: z.enum(LEAD_MEETING_MODES),
    meetingLocation: z.string().trim().max(140, "Location is too long"),
    futureContactDate: z.string().trim(),
    futurePeriodLabel: z.string().trim().max(80, "Time period note is too long"),
    notes: z.string().trim().max(500, "Notes must be 500 characters or fewer"),
  })
  .superRefine((values, ctx) => {
    if (values.status === "FOLLOW_UP") {
      if (!values.followUpDate) {
        ctx.addIssue({
          code: "custom",
          path: ["followUpDate"],
          message: "Follow-up date is required",
        });
      } else if (isPastDate(values.followUpDate)) {
        ctx.addIssue({
          code: "custom",
          path: ["followUpDate"],
          message: "Follow-up date cannot be in the past",
        });
      }

      if (!values.followUpTime) {
        ctx.addIssue({
          code: "custom",
          path: ["followUpTime"],
          message: "Follow-up time is required",
        });
      } else if (
        values.followUpDate &&
        !isPastDate(values.followUpDate) &&
        isPastDateTime(values.followUpDate, values.followUpTime)
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["followUpTime"],
          message: "Follow-up time must be in the future",
        });
      }
    }

    if (values.status === "MEETING_SCHEDULED") {
      if (!values.meetingDate) {
        ctx.addIssue({
          code: "custom",
          path: ["meetingDate"],
          message: "Meeting date is required",
        });
      } else if (isPastDate(values.meetingDate)) {
        ctx.addIssue({
          code: "custom",
          path: ["meetingDate"],
          message: "Meeting date cannot be in the past",
        });
      }

      if (!values.meetingTime) {
        ctx.addIssue({
          code: "custom",
          path: ["meetingTime"],
          message: "Meeting time is required",
        });
      } else if (
        values.meetingDate &&
        !isPastDate(values.meetingDate) &&
        isPastDateTime(values.meetingDate, values.meetingTime)
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["meetingTime"],
          message: "Meeting time must be in the future",
        });
      }

      if (!values.meetingLocation) {
        ctx.addIssue({
          code: "custom",
          path: ["meetingLocation"],
          message:
            values.meetingMode === "IN_PERSON"
              ? "Enter visit venue or client office address"
              : "Enter meeting link or platform (Google Meet / Zoom)",
        });
      }
    }

    if (values.status === "IN_FUTURE" && values.futureContactDate) {
      if (isPastDate(values.futureContactDate)) {
        ctx.addIssue({
          code: "custom",
          path: ["futureContactDate"],
          message: "Future date cannot be in the past",
        });
      }
    }
  });

export type ChangeStatusFormValues = z.infer<typeof changeStatusFormSchema>;

export const followUpFormSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, "Enter a follow-up subject")
      .max(120, "Subject is too long"),
    employeeId: z.string().trim().min(1, "Select an assigned employee"),
    followUpDate: z
      .string()
      .trim()
      .min(1, "Select a follow-up date")
      .refine((value) => !isPastDate(value), {
        message: "Follow-up date cannot be in the past",
      }),
    followUpTime: z.string().trim().min(1, "Select a follow-up time"),
    priority: z.enum(FOLLOW_UP_PRIORITIES).optional(),
    notes: z.string().trim().max(400),
  })
  .superRefine((values, ctx) => {
    if (
      values.followUpDate &&
      !isPastDate(values.followUpDate) &&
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

export type FollowUpFormValues = z.infer<typeof followUpFormSchema>;

export const meetingFormSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, "Enter a meeting title")
      .max(120, "Meeting title is too long"),
    employeeId: z.string().trim().min(1, "Select an assigned employee"),
    meetingDate: z
      .string()
      .trim()
      .min(1, "Select a meeting date")
      .refine((value) => !isPastDate(value), {
        message: "Meeting date cannot be in the past",
      }),
    meetingTime: z.string().trim().min(1, "Select a meeting time"),
    meetingMode: z.enum(LEAD_MEETING_MODES),
    location: z.string().trim().max(140, "Location is too long"),
    notes: z.string().trim().max(400),
  })
  .superRefine((values, ctx) => {
    if (
      values.meetingDate &&
      !isPastDate(values.meetingDate) &&
      values.meetingTime &&
      isPastDateTime(values.meetingDate, values.meetingTime)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["meetingTime"],
        message: "Meeting time must be in the future",
      });
    }

    if (!values.location) {
      ctx.addIssue({
        code: "custom",
        path: ["location"],
        message:
          values.meetingMode === "IN_PERSON"
            ? "Enter visit venue or client office address"
            : "Enter meeting link or platform (Google Meet / Zoom)",
      });
    }
  });

export type MeetingFormValues = z.infer<typeof meetingFormSchema>;
