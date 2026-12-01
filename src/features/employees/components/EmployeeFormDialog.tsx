"use client";

import { useMemo } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { AlertTriangle } from "lucide-react";
import { FormDatePicker, FormInput, FormSelect } from "@/components/forms";
import { Divider } from "@/components/layout/divider";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { SelectOption } from "@/types";
import {
  employeeFormSchema,
  findDuplicateEmployeeContacts,
  type EmployeeFormValues,
} from "../schemas/employee.schema";
import {
  EMPLOYEE_DEPARTMENTS,
  EMPLOYEE_DESIGNATIONS,
  EMPLOYEE_STATUSES,
  type EmployeeRecord,
} from "../types/employee.types";
import { generateNextEmployeeCode } from "../utils/employee.utils";

const designationOptions: readonly SelectOption[] = EMPLOYEE_DESIGNATIONS.map(
  (item) => ({
    label: item,
    value: item,
  }),
);

const departmentOptions: readonly SelectOption[] = EMPLOYEE_DEPARTMENTS.map(
  (item) => ({
    label: item,
    value: item,
  }),
);

const statusOptions: readonly SelectOption[] = EMPLOYEE_STATUSES.map(
  (status) => ({
    label: status === "ACTIVE" ? "Active" : "Inactive",
    value: status,
  }),
);

export interface EmployeeFormDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly employee?: EmployeeRecord | null;
  readonly existingEmployees: readonly EmployeeRecord[];
  readonly onSubmit: (values: EmployeeFormValues) => void;
}

function getDefaultValues(
  employee: EmployeeRecord | null | undefined,
  existingEmployees: readonly EmployeeRecord[],
): EmployeeFormValues {
  if (!employee) {
    return {
      employeeCode: generateNextEmployeeCode(existingEmployees),
      fullName: "",
      email: "",
      phone: "",
      designation: "Territory Rep",
      department: "Field Operations",
      joiningDate: "2026-11-11",
      status: "ACTIVE",
      monthlyLeadTarget: "20",
      monthlyCallTarget: "75",
    };
  }

  return {
    employeeCode: employee.employeeCode,
    fullName: employee.name,
    email: employee.email,
    phone: employee.phone,
    designation: employee.designation,
    department: employee.department,
    joiningDate: employee.joiningDate,
    status: employee.status,
    monthlyLeadTarget: String(employee.monthlyLeadTarget),
    monthlyCallTarget: String(employee.monthlyCallTarget),
  };
}

interface EmployeeFormContentProps {
  readonly employee?: EmployeeRecord | null;
  readonly existingEmployees: readonly EmployeeRecord[];
  readonly onCancel: () => void;
  readonly onSubmit: (values: EmployeeFormValues) => void;
}

function EmployeeFormContent({
  employee,
  existingEmployees,
  onCancel,
  onSubmit,
}: EmployeeFormContentProps) {
  const isEditMode = Boolean(employee);

  const form = useForm<EmployeeFormValues>({
    resolver: zodResolver(employeeFormSchema),
    defaultValues: getDefaultValues(employee, existingEmployees),
  });

  const watchedEmail = useWatch({ control: form.control, name: "email" }) ?? "";
  const watchedPhone = useWatch({ control: form.control, name: "phone" }) ?? "";

  const liveDuplicates = useMemo(
    () =>
      findDuplicateEmployeeContacts(
        existingEmployees,
        { email: watchedEmail, phone: watchedPhone },
        employee?.id,
      ),
    [employee?.id, existingEmployees, watchedEmail, watchedPhone],
  );

  const handleValidSubmit = (values: EmployeeFormValues) => {
    const duplicateCheck = findDuplicateEmployeeContacts(
      existingEmployees,
      { email: values.email, phone: values.phone },
      employee?.id,
    );

    if (duplicateCheck.duplicateEmail) {
      form.setError("email", {
        type: "manual",
        message: `Email already assigned to ${duplicateCheck.duplicateEmail.name} (${duplicateCheck.duplicateEmail.employeeCode}).`,
      });
    }

    if (duplicateCheck.duplicatePhone) {
      form.setError("phone", {
        type: "manual",
        message: `Phone number already assigned to ${duplicateCheck.duplicatePhone.name} (${duplicateCheck.duplicatePhone.employeeCode}).`,
      });
    }

    if (duplicateCheck.duplicateEmail || duplicateCheck.duplicatePhone) {
      return;
    }

    onSubmit(values);
    onCancel();
  };

  return (
    <form
      onSubmit={form.handleSubmit(handleValidSubmit)}
      className="space-y-5"
      noValidate
    >
      {liveDuplicates.duplicateEmail || liveDuplicates.duplicatePhone ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-warning/40 bg-warning/10 p-3 text-xs text-foreground"
        >
          <AlertTriangle
            className="mt-0.5 size-4 shrink-0 text-amber-600"
            aria-hidden="true"
          />
          <div className="space-y-1">
            {liveDuplicates.duplicateEmail ? (
              <p>
                <strong>Duplicate email detected:</strong> Matches{" "}
                {liveDuplicates.duplicateEmail.name} (
                {liveDuplicates.duplicateEmail.employeeCode}).
              </p>
            ) : null}
            {liveDuplicates.duplicatePhone ? (
              <p>
                <strong>Duplicate phone detected:</strong> Matches{" "}
                {liveDuplicates.duplicatePhone.name} (
                {liveDuplicates.duplicatePhone.employeeCode}).
              </p>
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <FormInput
          control={form.control}
          name="employeeCode"
          label="Employee ID"
          required
          readOnly
          inputClassName="bg-muted/40 font-mono"
          description="Auto-generated unique CRM identifier"
        />

        <FormInput
          control={form.control}
          name="fullName"
          label="Full Name"
          required
          placeholder="e.g., Arjun Deshmukh"
        />

        <FormInput
          control={form.control}
          name="email"
          type="email"
          label="Email Address"
          required
          placeholder="name@codebaza.in"
        />

        <FormInput
          control={form.control}
          name="phone"
          type="tel"
          label="Phone Number"
          required
          placeholder="+91 98200 12345"
        />
      </div>

      <Divider label="Role & Assignment" />

      <div className="grid gap-4 sm:grid-cols-2">
        <FormSelect
          control={form.control}
          name="designation"
          label="Designation"
          required
          options={designationOptions}
        />

        <FormSelect
          control={form.control}
          name="department"
          label="Department"
          required
          options={departmentOptions}
        />

        <FormDatePicker
          control={form.control}
          name="joiningDate"
          label="Joining Date"
          required
        />

        <FormSelect
          control={form.control}
          name="status"
          label="Account Status"
          required
          options={statusOptions}
          description={
            isEditMode
              ? "Inactive employees remain linked to historical records but cannot receive new leads."
              : undefined
          }
        />
      </div>

      <Divider label="Monthly Targets" />

      <div className="grid gap-4 sm:grid-cols-2">
        <FormInput
          control={form.control}
          name="monthlyLeadTarget"
          type="number"
          min={1}
          max={5000}
          label="Monthly Lead Target"
          required
          placeholder="20"
        />

        <FormInput
          control={form.control}
          name="monthlyCallTarget"
          type="number"
          min={1}
          max={10000}
          label="Monthly Call Target"
          required
          placeholder="75"
        />
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">
          {isEditMode ? "Save Changes" : "Add Employee"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function EmployeeFormDialog({
  open,
  onOpenChange,
  employee,
  existingEmployees,
  onSubmit,
}: EmployeeFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {employee
              ? `Edit Employee · ${employee.employeeCode}`
              : "Add New Employee"}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {employee
              ? "Update contact information, role, status, and monthly KPI targets."
              : "Create an employee record with an auto-generated ID and unique contact checks."}
          </DialogDescription>
        </DialogHeader>

        {open ? (
          <EmployeeFormContent
            key={employee?.id ?? "new"}
            employee={employee}
            existingEmployees={existingEmployees}
            onCancel={() => onOpenChange(false)}
            onSubmit={onSubmit}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

