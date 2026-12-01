import { isAfter, isValid, parseISO } from "date-fns";
import { z } from "zod";
import { DASHBOARD_DATE_RANGE_PRESETS } from "../types/dashboard.types";

export const dashboardFilterSchema = z
  .object({
    preset: z.enum(DASHBOARD_DATE_RANGE_PRESETS),
    customFrom: z.string(),
    customTo: z.string(),
  })
  .superRefine((value, ctx) => {
    if (value.preset !== "custom") {
      return;
    }

    if (!value.customFrom) {
      ctx.addIssue({
        code: "custom",
        path: ["customFrom"],
        message: "Select a start date",
      });
      return;
    }

    if (!value.customTo) {
      ctx.addIssue({
        code: "custom",
        path: ["customTo"],
        message: "Select an end date",
      });
      return;
    }

    const fromDate = parseISO(value.customFrom);
    const toDate = parseISO(value.customTo);

    if (!isValid(fromDate) || !isValid(toDate)) {
      ctx.addIssue({
        code: "custom",
        path: ["customTo"],
        message: "Enter valid start and end dates",
      });
      return;
    }

    if (isAfter(fromDate, toDate)) {
      ctx.addIssue({
        code: "custom",
        path: ["customTo"],
        message: "End date must be on or after start date",
      });
    }
  });

export type DashboardFilterSchemaValues = z.infer<typeof dashboardFilterSchema>;

