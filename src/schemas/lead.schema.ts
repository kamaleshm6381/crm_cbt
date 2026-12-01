import { z } from "zod";
import {
  LEAD_SOURCES,
  LEAD_STATUSES,
  PRIORITY_LEVELS,
} from "@/config/constants";
import {
  emailSchema,
  nonEmptyStringSchema,
  phoneSchema,
  positiveAmountSchema,
} from "./common";

export const leadFormSchema = z.object({
  name: nonEmptyStringSchema.max(100, "Name must be 100 characters or fewer"),
  company: nonEmptyStringSchema.max(120, "Company name is too long"),
  email: emailSchema,
  phone: phoneSchema,
  status: z.enum(LEAD_STATUSES),
  source: z.enum(LEAD_SOURCES),
  priority: z.enum(PRIORITY_LEVELS),
  estimatedValue: positiveAmountSchema,
  assignedToId: nonEmptyStringSchema,
  city: nonEmptyStringSchema.max(80),
  state: nonEmptyStringSchema.max(80),
});

export type LeadFormValues = z.infer<typeof leadFormSchema>;

