import { z } from "zod";
import {
  EMPLOYEE_DEPARTMENTS,
  EMPLOYEE_DESIGNATIONS,
  EMPLOYEE_STATUSES,
  type EmployeeRecord,
} from "../types/employee.types";

function intRangeStringField(min: number, max: number, label: string) {
  return z
    .string()
    .trim()
    .min(1, `Enter ${label}`)
    .refine(
      (value) => {
        if (!/^\d+$/.test(value)) {
          return false;
        }
        const parsed = Number(value);
        return Number.isInteger(parsed) && parsed >= min && parsed <= max;
      },
      { message: `${label} must be between ${min} and ${max}` },
    );
}

export const employeeFormSchema = z.object({
  employeeCode: z
    .string()
    .trim()
    .min(3, "Employee ID is required")
    .max(24, "Employee ID is too long"),
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(100, "Full name is too long"),
  email: z.email("Enter a valid email address").max(120, "Email is too long"),
  phone: z
    .string()
    .trim()
    .min(10, "Enter a valid 10+ digit phone number")
    .max(18, "Phone number must be 18 characters or fewer")
    .regex(/^[+\d\s()-]+$/, "Use digits, spaces, +, -, or parentheses only"),
  designation: z.enum(EMPLOYEE_DESIGNATIONS),
  department: z.enum(EMPLOYEE_DEPARTMENTS),
  joiningDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Select a valid joining date"),
  status: z.enum(EMPLOYEE_STATUSES),
  monthlyLeadTarget: intRangeStringField(1, 5000, "monthly lead target"),
  monthlyCallTarget: intRangeStringField(1, 10000, "monthly call target"),
});

export type EmployeeFormValues = z.infer<typeof employeeFormSchema>;

export const employeeTargetsSchema = z.object({
  monthlyLeadTarget: intRangeStringField(1, 5000, "monthly lead target"),
  monthlyCallTarget: intRangeStringField(1, 10000, "monthly call target"),
  monthlyConversionTarget: intRangeStringField(
    1,
    2000,
    "monthly conversion target",
  ),
  monthlyMeetingTarget: intRangeStringField(0, 1000, "meeting target"),
});

export type EmployeeTargetsFormValues = z.infer<typeof employeeTargetsSchema>;

export function normalizeEmployeePhoneDigits(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.length > 10 ? digits.slice(-10) : digits;
}

export function findDuplicateEmployeeContacts(
  employees: readonly EmployeeRecord[],
  candidate: { readonly email: string; readonly phone: string },
  excludeEmployeeId?: string,
): {
  readonly duplicateEmail?: EmployeeRecord;
  readonly duplicatePhone?: EmployeeRecord;
} {
  const targetEmail = candidate.email.trim().toLowerCase();
  const targetPhone = normalizeEmployeePhoneDigits(candidate.phone);

  let duplicateEmail: EmployeeRecord | undefined;
  let duplicatePhone: EmployeeRecord | undefined;

  for (const emp of employees) {
    if (excludeEmployeeId && emp.id === excludeEmployeeId) {
      continue;
    }
    if (!duplicateEmail && emp.email.trim().toLowerCase() === targetEmail) {
      duplicateEmail = emp;
    }
    if (
      !duplicatePhone &&
      targetPhone.length >= 10 &&
      normalizeEmployeePhoneDigits(emp.phone) === targetPhone
    ) {
      duplicatePhone = emp;
    }
  }

  return { duplicateEmail, duplicatePhone };
}

