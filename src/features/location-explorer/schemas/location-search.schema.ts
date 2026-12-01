import { z } from "zod";
import { BUSINESS_CATEGORIES } from "../types/location-explorer.types";

export const locationSearchSchema = z
  .object({
    district: z.string().trim().max(80, "District name is too long"),
    pincode: z
      .string()
      .trim()
      .refine((value) => value === "" || /^\d{6}$/.test(value), {
        message: "Pincode must be a 6-digit number",
      }),
    particularLocation: z
      .string()
      .trim()
      .max(120, "Particular location is too long"),
    category: z.enum(BUSINESS_CATEGORIES),
    keyword: z.string().trim().max(80, "Keyword is too long"),
  })
  .superRefine((values, ctx) => {
    const hasLocationInput =
      values.district.length > 0 ||
      values.pincode.length > 0 ||
      values.particularLocation.length > 0;

    if (!hasLocationInput) {
      ctx.addIssue({
        code: "custom",
        path: ["district"],
        message:
          "Enter at least one search field (District, Pincode, or Particular Location)",
      });
    }
  });

export type LocationSearchFormValues = z.infer<typeof locationSearchSchema>;
