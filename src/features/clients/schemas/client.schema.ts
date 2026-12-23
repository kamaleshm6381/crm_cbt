import { z } from "zod";
import {
  CLIENT_BILL_STATUSES,
  CLIENT_BILLING_CYCLES,
  CLIENT_INVOICE_TYPES,
  CLIENT_PAYMENT_METHODS,
  PAYMENT_PLAN_TYPES,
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

export const scheduleStageDraftSchema = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(2, "Stage title is required").max(80),
  invoiceType: z.enum(CLIENT_INVOICE_TYPES),
  amountInr: z
    .number()
    .finite("Invalid amount")
    .positive("Amount must be greater than 0"),
  dueDate: z.string().trim().regex(isoDateRegex, "Select a valid due date"),
  notes: z.string().trim().max(240).optional(),
});

export const contractConversionSchema = z
  .object({
    quotationNumber: z.string().trim().min(3, "Quotation # is required").max(40),
    contractTitle: z.string().trim().min(2, "Contract / Project title is required").max(120),
    serviceDetails: z.string().trim().min(2, "Service details are required").max(500),
    totalQuotationAmountInr: z
      .string()
      .trim()
      .min(1, "Enter total quotation amount")
      .refine((v) => {
        const parsed = Number(v);
        return Number.isFinite(parsed) && parsed > 0;
      }, "Quotation amount must be greater than 0"),
    startDate: z.string().trim().regex(isoDateRegex, "Select contract start date"),
    endDate: z.string().trim().regex(isoDateRegex, "Select contract end date"),
    paymentTerms: z.string().trim().min(2, "Payment terms required").max(200),
    paymentPlanType: z.enum(PAYMENT_PLAN_TYPES),
    installmentMonths: z
      .string()
      .trim()
      .refine((v) => {
        const n = Number(v);
        return Number.isInteger(n) && n >= 1 && n <= 36;
      }, "Months must be 1 to 36"),
    immediatePaid: z.boolean(),
    immediatePaymentMethod: z.enum(CLIENT_PAYMENT_METHODS),
    immediateReferenceNo: z.string().trim().max(80),
    autoRenewalEnabled: z.boolean(),
    yearlyRenewalAmountInr: z
      .string()
      .trim()
      .refine((v) => {
        if (!v) return true;
        const n = Number(v);
        return Number.isFinite(n) && n >= 0;
      }, "Renewal amount must be 0 or greater"),
    nextRenewalDate: z
      .string()
      .trim()
      .regex(isoDateRegex, "Select renewal date"),
    notes: z.string().trim().max(500),
  })
  .refine((data) => data.endDate >= data.startDate, {
    path: ["endDate"],
    message: "Contract end date must be on or after start date",
  });

export type ContractConversionFormValues = z.infer<
  typeof contractConversionSchema
>;

export const recordPaymentSchema = z.object({
  billId: z.string().trim().min(1, "Select an invoice/stage to pay"),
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

export const editPaymentSchema = z.object({
  paymentDate: z
    .string()
    .trim()
    .regex(isoDateRegex, "Select a valid payment date"),
  paymentMethod: z.enum(CLIENT_PAYMENT_METHODS),
  referenceNo: z.string().trim().max(80, "Reference is too long"),
  description: z.string().trim().min(2, "Description is required").max(160),
  notes: z.string().trim().max(400, "Notes must be 400 characters or fewer"),
  editReason: z
    .string()
    .trim()
    .min(3, "Provide a brief reason for audit history")
    .max(200),
});

export type EditPaymentFormValues = z.infer<typeof editPaymentSchema>;

export const contractAdjustmentSchema = z.object({
  adjustmentAmountInr: z
    .string()
    .trim()
    .min(1, "Enter adjustment amount")
    .refine((v) => {
      const n = Number(v);
      return Number.isFinite(n) && n !== 0;
    }, "Adjustment cannot be 0"),
  reason: z.string().trim().min(4, "Authorization reason is required").max(240),
});

export type ContractAdjustmentFormValues = z.infer<
  typeof contractAdjustmentSchema
>;

export const completeRenewalSchema = z.object({
  renewalAmountInr: z
    .string()
    .trim()
    .min(1, "Enter renewal amount")
    .refine((v) => {
      const n = Number(v);
      return Number.isFinite(n) && n > 0;
    }, "Renewal amount must be greater than 0"),
  renewalStartDate: z
    .string()
    .trim()
    .regex(isoDateRegex, "Select valid cycle start date"),
  newExpiryDate: z
    .string()
    .trim()
    .regex(isoDateRegex, "Select valid expiry date"),
  paymentStatus: z.enum(["PAID", "PENDING"]),
  paymentMethod: z.enum(CLIENT_PAYMENT_METHODS),
  referenceNo: z.string().trim().max(80),
  notes: z.string().trim().max(400),
});

export type CompleteRenewalFormValues = z.infer<typeof completeRenewalSchema>;
