import { z } from "zod";
import { LEAD_MANAGEMENT_PRIORITIES } from "@/features/leads/types/lead.types";
import {
  PIPELINE_ANALYTICS_PRESETS,
  SALES_PIPELINE_STAGES,
} from "../types/pipeline.types";

const optionalIsoDateSchema = z
  .string()
  .trim()
  .refine((val) => val === "" || /^\d{4}-\d{2}-\d{2}$/.test(val), {
    message: "Enter a valid date (YYYY-MM-DD)",
  });

export const opportunityValueSchema = z.object({
  dealValueInr: z
    .string()
    .trim()
    .min(1, "Enter estimated deal value in INR")
    .refine((val) => {
      const numeric = Number(val);
      return Number.isFinite(numeric) && numeric >= 0 && numeric <= 500000000;
    }, "Deal value must be a valid amount between ₹0 and ₹50,00,00,000"),
  probabilityPct: z
    .string()
    .trim()
    .min(1, "Enter probability percentage")
    .refine((val) => {
      const numeric = Number(val);
      return Number.isInteger(numeric) && numeric >= 0 && numeric <= 100;
    }, "Probability must be a whole number from 0 to 100"),
  expectedClosingDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Select a valid expected closing date"),
  priority: z.enum(LEAD_MANAGEMENT_PRIORITIES),
  contactEmail: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
      "Enter a valid email address",
    ),
  closingNote: z
    .string()
    .trim()
    .max(300, "Closing note must be 300 characters or fewer"),
});

export type OpportunityValueFormValues = z.infer<typeof opportunityValueSchema>;

export function createStageTransitionSchema(options: {
  readonly requireNote: boolean;
  readonly requireAdminReopenConfirm: boolean;
}) {
  return z
    .object({
      targetStage: z.enum(SALES_PIPELINE_STAGES),
      note: z
        .string()
        .trim()
        .max(300, "Transition note must be 300 characters or fewer"),
      adminReopenConfirmed: z.boolean(),
    })
    .superRefine((values, ctx) => {
      if (options.requireAdminReopenConfirm && !values.adminReopenConfirmed) {
        ctx.addIssue({
          code: "custom",
          path: ["adminReopenConfirmed"],
          message:
            "Confirm authorized admin approval before reopening a closed opportunity.",
        });
      }

      if (options.requireNote && values.note.trim().length < 5) {
        ctx.addIssue({
          code: "custom",
          path: ["note"],
          message:
            "Enter a brief reason (at least 5 characters) for this stage change.",
        });
      }
    });
}

export type StageTransitionFormValues = z.infer<
  ReturnType<typeof createStageTransitionSchema>
>;

export const pipelineFilterSchema = z
  .object({
    search: z.string().max(120),
    employeeId: z.string(),
    sources: z.array(z.string()),
    priorities: z.array(z.enum(LEAD_MANAGEMENT_PRIORITIES)),
    stages: z.array(z.enum(SALES_PIPELINE_STAGES)),
    dateFrom: optionalIsoDateSchema,
    dateTo: optionalIsoDateSchema,
  })
  .superRefine((values, ctx) => {
    if (
      values.dateFrom &&
      values.dateTo &&
      values.dateFrom > values.dateTo
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["dateTo"],
        message: "End date must be on or after start date",
      });
    }
  });

export const pipelineAnalyticsRangeSchema = z
  .object({
    preset: z.enum(PIPELINE_ANALYTICS_PRESETS),
    customFrom: optionalIsoDateSchema,
    customTo: optionalIsoDateSchema,
  })
  .superRefine((values, ctx) => {
    if (values.preset === "custom") {
      if (!values.customFrom || !values.customTo) {
        ctx.addIssue({
          code: "custom",
          path: ["customFrom"],
          message: "Select both start and end dates for a custom range",
        });
      } else if (values.customFrom > values.customTo) {
        ctx.addIssue({
          code: "custom",
          path: ["customTo"],
          message: "Custom end date must be on or after start date",
        });
      }
    }
  });

