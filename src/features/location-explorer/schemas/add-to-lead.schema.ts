import { z } from "zod";
import { LEAD_MANAGEMENT_PRIORITIES } from "@/features/leads/types/lead.types";
import {
  BUSINESS_CATEGORIES,
  SAVE_AS_LEAD_SERVICES,
} from "../types/location-explorer.types";

const requiredPhoneSchema = z
  .string()
  .trim()
  .min(
    1,
    "Phone number is required to save as a Lead. Edit business details or enter a contact number.",
  )
  .min(10, "Enter a valid 10+ digit phone number")
  .max(18, "Phone number must be 18 characters or fewer")
  .regex(/^[+\d\s()-]+$/, "Use digits, spaces, +, -, or parentheses only");

export const addToLeadSchema = z.object({
  businessName: z
    .string()
    .trim()
    .min(2, "Business name must be at least 2 characters")
    .max(120, "Business name is too long"),
  phone: requiredPhoneSchema,
  fullAddress: z
    .string()
    .trim()
    .min(4, "Address is required to save this lead")
    .max(260, "Address is too long"),
  category: z.enum(BUSINESS_CATEGORIES),
  requiredService: z.enum(SAVE_AS_LEAD_SERVICES),
  priority: z.enum(LEAD_MANAGEMENT_PRIORITIES),
  assignedEmployeeId: z.string().trim(),
});

export type AddToLeadFormValues = z.infer<typeof addToLeadSchema>;
