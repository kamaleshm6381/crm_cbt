import { z } from "zod";
import { DEFAULT_PAGE_SIZE } from "@/config/constants";

export const nonEmptyStringSchema = z
  .string()
  .trim()
  .min(1, "This field is required");

export const emailSchema = z
  .string()
  .trim()
  .pipe(z.email("Enter a valid email address"));

export const phoneSchema = z
  .string()
  .trim()
  .min(7, "Phone number is too short")
  .max(20, "Phone number is too long")
  .regex(/^[+\d\s()-]+$/, "Enter a valid phone number");

export const positiveAmountSchema = z.coerce
  .number()
  .min(0, "Amount must be zero or greater");

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(DEFAULT_PAGE_SIZE),
});

export type PaginationInput = z.infer<typeof paginationSchema>;

