import { z } from "zod";
import {
  CLIENT_BILL_STATUSES,
  CLIENT_BILLING_CYCLES,
  CLIENT_PAYMENT_METHODS,
} from "../types/client.types";

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const clientBillingSetupSchema = z.object({
  billingCycle: z.enum(CLIENT_BILLING_CYCLES),
  billAmountInr: z
    .string()
    .trim()
    .min(1, "Enter bill amount")
    .refine(
      (value) => {
        const parsed = Number(value);
        return Number.isFinite(parsed) && parsed > 0;
      },
      { message: "Bill amount must be greater than 0" },
    ),
  billingStartDate: z
    .string()
    .trim()
    .regex(isoDateRegex, "Select a valid start date"),
  nextDueDate: z
    .string()
    .trim()
    .regex(isoDateRegex, "Select a valid due date"),
  paymentStatus: z.enum(CLIENT_BILL_STATUSES),
  reminderDaysBefore: z
    .string()
    .trim()
    .refine(
      (value) => {
        const parsed = Number(value);
        return Number.isInteger(parsed) && parsed >= 0 && parsed <= 60;
      },
      { message: "Reminder days must be between 0 and 60" },
    ),
  notes: z.string().trim().max(400, "Notes must be 400 characters or fewer"),
});

export type ClientBillingSetupFormValues = z.infer<
  typeof clientBillingSetupSchema
>;

export const recordPaymentSchema = z.object({
  billId: z.string().trim().min(1, "Select a bill to pay"),
  paidAmountInr: z
    .string()
    .trim()
    .min(1, "Enter payment amount")
    .refine(
      (value) => {
        const parsed = Number(value);
        return Number.isFinite(parsed) && parsed > 0;
      },
      { message: "Payment amount must be greater than 0" },
    ),
  paymentDate: z
    .string()
    .trim()
    .regex(isoDateRegex, "Select a valid payment date"),
  dueDate: z
    .string()
    .trim()
    .regex(isoDateRegex, "Select a valid due date"),
  paymentMethod: z.enum(CLIENT_PAYMENT_METHODS),
  referenceNo: z.string().trim().max(80, "Reference is too long"),
  notes: z.string().trim().max(400, "Notes must be 400 characters or fewer"),
});

export type RecordPaymentFormValues = z.infer<typeof recordPaymentSchema>;
