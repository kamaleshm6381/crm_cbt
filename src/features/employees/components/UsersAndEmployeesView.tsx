"use client";

import { useMemo, useState } from "react";
import {
  Building2,
  Eye,
  EyeOff,
  KeyRound,
  Pencil,
  Plus,
  Shield,
  Trash2,
  UserCheck,
  UserX,
} from "lucide-react";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { PageHeader } from "@/components/common/page-header";
import { StatCard } from "@/components/common/stat-card";
import { StatusBadge } from "@/components/common/status-badge";
import { TablePagination } from "@/components/common/table-pagination";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CRM_ROLE_LABELS,
  CRM_ROLES,
  type CrmRole,
} from "@/config/permissions";
import { SEED_DEPARTMENTS, SEED_EMPLOYEES, SEED_USERS } from "@/data/seed-v3";
import { useAuth } from "@/features/auth/hooks/useAuth";
import {
  EMPLOYEE_DESIGNATIONS,
  type EmployeeDesignation,
  type EmployeeRecord,
} from "@/features/employees/types/employee.types";
import { getInitials } from "@/lib/formatters";
import { ensureCrmV3Bootstrapped } from "@/lib/storage/bootstrap";
import { CRM_V3_STORAGE_KEYS } from "@/lib/storage/keys";
import { readStorageJson, writeStorageJson } from "@/lib/storage/repository";
import { EMPLOYEES_WORKSPACE_KEY } from "@/lib/workspace-keys";
import { notifyCrm } from "@/stores/notification-store";
import type { CrmUserAccount, DepartmentRecord } from "@/types/v3";
import { useQueryClient } from "@tanstack/react-query";

interface UnifiedStaffRow {
  readonly employee: EmployeeRecord;
  readonly user: CrmUserAccount | null;
}

export function UsersAndEmployeesView() {
  const queryClient = useQueryClient();
  const { session, can } = useAuth();

  const [users, setUsers] = useState<readonly CrmUserAccount[]>(() => {
    ensureCrmV3Bootstrapped();
    return readStorageJson(CRM_V3_STORAGE_KEYS.users, SEED_USERS).data;
  });
  const [employees, setEmployees] = useState<readonly EmployeeRecord[]>(() => {
    ensureCrmV3Bootstrapped();
    return readStorageJson(CRM_V3_STORAGE_KEYS.employees, SEED_EMPLOYEES).data;
  });
  const [departments] = useState<readonly DepartmentRecord[]>(() => {
    ensureCrmV3Bootstrapped();
    return readStorageJson(CRM_V3_STORAGE_KEYS.departments, SEED_DEPARTMENTS)
      .data;
  });

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("ALL");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Create / Edit Dialog State
  const [formOpen, setFormOpen] = useState(false);
  const [editingRow, setEditingRow] = useState<UnifiedStaffRow | null>(null);
  const [employeeCode, setEmployeeCode] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("+91 98400 00000");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("Welcome@123");
  const [showFormPw, setShowFormPw] = useState(false);
  const [role, setRole] = useState<CrmRole>("LEAD_GENERATOR");
  const [designation, setDesignation] =
    useState<EmployeeDesignation>("Inside Sales SDR");
  const [departmentId, setDepartmentId] = useState("dept-leadgen");
  const [status, setStatus] = useState<"ACTIVE" | "INACTIVE">("ACTIVE");
  const [monthlyLeadTarget, setMonthlyLeadTarget] = useState("15");
  const [monthlyCallTarget, setMonthlyCallTarget] = useState("25");
  const [formError, setFormError] = useState<string | null>(null);

  // Password Update Dialog State
  const [pwTarget, setPwTarget] = useState<CrmUserAccount | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [showNewPw, setShowNewPw] = useState(false);

  // Delete Confirm State
  const [deleteTarget, setDeleteTarget] = useState<UnifiedStaffRow | null>(null);

  const combinedRows: readonly UnifiedStaffRow[] = useMemo(() => {
    return employees.map((emp) => ({
      employee: emp,
      user: users.find((u) => u.employeeId === emp.id) ?? null,
    }));
  }, [employees, users]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return combinedRows.filter(({ employee, user }) => {
      if (roleFilter !== "ALL" && user?.role !== roleFilter) return false;
      if (!q) return true;
      return (
        employee.name.toLowerCase().includes(q) ||
        employee.employeeCode.toLowerCase().includes(q) ||
        employee.email.toLowerCase().includes(q) ||
        (user?.username.toLowerCase().includes(q) ?? false)
      );
    });
  }, [combinedRows, search, roleFilter]);

  const paginated = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page, pageSize]);

  function persistBoth(
    nextUsers: readonly CrmUserAccount[],
    nextEmployees: readonly EmployeeRecord[],
  ) {
    setUsers(nextUsers);
    setEmployees(nextEmployees);
    writeStorageJson(CRM_V3_STORAGE_KEYS.users, nextUsers);
    writeStorageJson(CRM_V3_STORAGE_KEYS.employees, nextEmployees);
    queryClient.setQueryData(EMPLOYEES_WORKSPACE_KEY, nextEmployees);
  }

  function openCreateDialog() {
    setEditingRow(null);
    setEmployeeCode(`EMP-${1001 + employees.length}`);
    setFullName("");
    setEmail("");
    setPhone("+91 98400 00000");
    setUsername("");
    setPassword("Welcome@123");
    setShowFormPw(false);
    setRole("LEAD_GENERATOR");
    setDesignation("Inside Sales SDR");
    setDepartmentId("dept-leadgen");
    setStatus("ACTIVE");
    setMonthlyLeadTarget("15");
    setMonthlyCallTarget("25");
    setFormError(null);
    setFormOpen(true);
  }

  function openEditDialog(row: UnifiedStaffRow) {
    setEditingRow(row);
    setEmployeeCode(row.employee.employeeCode);
    setFullName(row.employee.name);
    setEmail(row.employee.email);
    setPhone(row.employee.phone);
    setUsername(row.user?.username ?? "");
    setPassword(row.user?.demoPassword ?? "Welcome@123");
    setShowFormPw(false);
    setRole(row.user?.role ?? "TELECALLER");
    setDesignation(row.employee.designation);
    setDepartmentId(row.user?.departmentId ?? "dept-telecalling");
    setStatus(row.employee.status);
    setMonthlyLeadTarget(String(row.employee.monthlyLeadTarget));
    setMonthlyCallTarget(String(row.employee.monthlyCallTarget));
    setFormError(null);
    setFormOpen(true);
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (
      fullName.trim().length < 2 ||
      username.trim().length < 3 ||
      !email.includes("@") ||
      employeeCode.trim().length < 2
    ) {
      setFormError(
        "Enter valid Employee ID, Full Name, Username (3+ chars), and Email.",
      );
      return;
    }

    const dupUser = users.find(
      (u) =>
        u.employeeId !== editingRow?.employee.id &&
        (u.username.toLowerCase() === username.trim().toLowerCase() ||
          u.email.toLowerCase() === email.trim().toLowerCase()),
    );
    if (dupUser) {
      setFormError("Username or email is already in use by another account.");
      return;
    }

    const now = new Date().toISOString();
    const dept = departments.find((d) => d.id === departmentId);
    const empDept: EmployeeRecord["department"] =
      dept?.name === "Field Operations"
        ? "Field Operations"
        : dept?.name === "Lead Generation"
          ? "Inside Sales"
          : dept?.name === "Follow-up & Client Relations"
            ? "Regional Accounts"
            : "Enterprise Sales";

    const leadTarget = Math.max(1, Number(monthlyLeadTarget) || 15);
    const callTarget = Math.max(1, Number(monthlyCallTarget) || 25);
    const initials = getInitials(fullName.trim());

    if (editingRow) {
      const updatedEmp: EmployeeRecord = {
        ...editingRow.employee,
        employeeCode: employeeCode.trim(),
        name: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        designation,
        department: empDept,
        status,
        initials,
        monthlyLeadTarget: leadTarget,
        monthlyCallTarget: callTarget,
        updatedAt: now,
      };

      const nextEmps = employees.map((item) =>
        item.id === updatedEmp.id ? updatedEmp : item,
      );

      let nextUsers: readonly CrmUserAccount[];
      if (editingRow.user) {
        const updatedUser: CrmUserAccount = {
          ...editingRow.user,
          username: username.trim(),
          email: email.trim(),
          demoPassword: password.trim() || editingRow.user.demoPassword,
          fullName: fullName.trim(),
          role,
          departmentId,
          status,
          initials,
          updatedAt: now,
        };
        nextUsers = users.map((u) =>
          u.id === updatedUser.id ? updatedUser : u,
        );
      } else {
        const createdUser: CrmUserAccount = {
          id: `usr-${Date.now()}`,
          employeeId: updatedEmp.id,
          username: username.trim(),
          email: email.trim(),
          demoPassword: password.trim() || "Welcome@123",
          fullName: fullName.trim(),
          role,
          departmentId,
          status,
          initials,
          createdAt: now,
          updatedAt: now,
        };
        nextUsers = [createdUser, ...users];
      }

      persistBoth(nextUsers, nextEmps);
      notifyCrm({
        title: "Employee & User Updated",
        message: `${updatedEmp.name} (@${username.trim()}) updated.`,
        tone: "success",
        category: "employee",
      });
    } else {
      if (password.trim().length < 4) {
        setFormError("Set an initial password of at least 4 characters.");
        return;
      }

      const empId = `emp-${Date.now()}`;
      const newEmp: EmployeeRecord = {
        id: empId,
        employeeCode: employeeCode.trim(),
        name: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        designation,
        department: empDept,
        joiningDate: now.slice(0, 10),
        status,
        initials,
        monthlyLeadTarget: leadTarget,
        monthlyCallTarget: callTarget,
        monthlyConversionTarget: 4,
        monthlyMeetingTarget: 5,
        createdAt: now,
        updatedAt: now,
      };
      const newUser: CrmUserAccount = {
        id: `usr-${Date.now()}`,
        employeeId: empId,
        username: username.trim(),
        email: email.trim(),
        demoPassword: password.trim(),
        fullName: fullName.trim(),
        role,
        departmentId,
        status,
        initials,
        createdAt: now,
        updatedAt: now,
      };
      persistBoth([newUser, ...users], [newEmp, ...employees]);
      notifyCrm({
        title: "Employee & Login Created",
        message: `${newEmp.name} (@${newUser.username}) created as ${CRM_ROLE_LABELS[role]}.`,
        tone: "success",
        category: "employee",
      });
    }

    setFormOpen(false);
  }

  function handleToggleStatus(row: UnifiedStaffRow) {
    const nextStatus =
      row.employee.status === "ACTIVE"
        ? ("INACTIVE" as const)
        : ("ACTIVE" as const);
    const now = new Date().toISOString();
    const nextEmps = employees.map((e) =>
      e.id === row.employee.id ? { ...e, status: nextStatus, updatedAt: now } : e,
    );
    const nextUsers = users.map((u) =>
      u.employeeId === row.employee.id
        ? { ...u, status: nextStatus, updatedAt: now }
        : u,
    );
    persistBoth(nextUsers, nextEmps);
    notifyCrm({
      title: "Status Updated",
      message: `${row.employee.name} is now ${nextStatus}.`,
      tone: "info",
      category: "employee",
    });
  }

  function handlePasswordUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!pwTarget || newPassword.trim().length < 4) return;
    const now = new Date().toISOString();
    const nextUsers = users.map((u) =>
      u.id === pwTarget.id
        ? { ...u, demoPassword: newPassword.trim(), updatedAt: now }
        : u,
    );
    persistBoth(nextUsers, employees);
    notifyCrm({
      title: "Password Updated",
      message: `Login password updated for @${pwTarget.username}.`,
      tone: "success",
      category: "employee",
    });
    setPwTarget(null);
    setNewPassword("");
  }

  function handleDeleteConfirm() {
    if (!deleteTarget) return;
    if (session && deleteTarget.employee.id === session.employeeId) {
      notifyCrm({
        title: "Action Blocked",
        message: "You cannot delete the currently signed-in account.",
        tone: "error",
        category: "employee",
      });
      setDeleteTarget(null);
      return;
    }
    const nextEmps = employees.filter((e) => e.id !== deleteTarget.employee.id);
    const nextUsers = users.filter(
      (u) => u.employeeId !== deleteTarget.employee.id,
    );
    persistBoth(nextUsers, nextEmps);
    notifyCrm({
      title: "Employee & User Deleted",
      message: `${deleteTarget.employee.name} removed from directory and login access.`,
      tone: "warning",
      category: "employee",
    });
    setDeleteTarget(null);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Organization"
        title="Users & Employees"
        description="Unified employee directory and login account management — create staff with ID & password, edit profiles, update passwords, and manage status."
        actions={
          can("users", "CREATE") || can("employees", "CREATE") ? (
            <Button onClick={openCreateDialog}>
              <Plus className="mr-1.5 size-4" />
              Add Employee &amp; User
            </Button>
          ) : null
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Staff & Users"
          value={employees.length}
          tone="primary"
          icon={<Shield className="size-4" />}
        />
        <StatCard
          title="Active Accounts"
          value={employees.filter((e) => e.status === "ACTIVE").length}
          tone="success"
          icon={<UserCheck className="size-4" />}
        />
        <StatCard
          title="Inactive Accounts"
          value={employees.filter((e) => e.status === "INACTIVE").length}
          tone="danger"
          icon={<UserX className="size-4" />}
        />
        <StatCard
          title="Departments"
          value={departments.length}
          tone="warning"
          icon={<Building2 className="size-4" />}
        />
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-base">
            Employee &amp; Login Directory
          </CardTitle>
          <div className="flex flex-wrap gap-2">
            <Input
              placeholder="Search name, EMP ID, username..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-64"
            />
            <Select
              value={roleFilter}
              onValueChange={(v) => {
                setRoleFilter(v ?? "ALL");
                setPage(1);
              }}
            >
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Filter by role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Roles</SelectItem>
                {CRM_ROLES.map((r) => (
                  <SelectItem key={r} value={r}>
                    {CRM_ROLE_LABELS[r]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs text-muted-foreground">
                  <th className="py-2.5 pr-4 font-semibold">Employee</th>
                  <th className="py-2.5 pr-4 font-semibold">Login ID</th>
                  <th className="py-2.5 pr-4 font-semibold">Role &amp; Dept</th>
                  <th className="py-2.5 pr-4 font-semibold">Status &amp; Password</th>
                  <th className="py-2.5 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginated.map((row) => {
                  const dept = departments.find(
                    (d) => d.id === row.user?.departmentId,
                  );
                  return (
                    <tr
                      key={row.employee.id}
                      className="border-b border-border/60 last:border-0"
                    >
                      <td className="py-3 pr-4">
                        <div className="font-medium">{row.employee.name}</div>
                        <div className="text-xs text-muted-foreground">
                          {row.employee.employeeCode} · {row.employee.email}
                        </div>
                      </td>
                      <td className="py-3 pr-4 font-mono text-xs">
                        {row.user?.username ?? "—"}
                      </td>
                      <td className="py-3 pr-4">
                        {row.user ? (
                          <StatusBadge tone="info">
                            {CRM_ROLE_LABELS[row.user.role]}
                          </StatusBadge>
                        ) : null}
                        <div className="mt-1 text-xs text-muted-foreground">
                          {dept?.name ?? row.employee.department}
                        </div>
                      </td>
                      <td className="py-3 pr-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(row)}
                            title="Click to toggle Active/Inactive"
                            className="cursor-pointer"
                          >
                            <StatusBadge
                              tone={
                                row.employee.status === "ACTIVE"
                                  ? "success"
                                  : "neutral"
                              }
                            >
                              {row.employee.status}
                            </StatusBadge>
                          </button>
                          {row.user && can("users", "EDIT") ? (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setPwTarget(row.user);
                                setNewPassword("");
                                setShowNewPw(false);
                              }}
                              className="h-6 px-2 text-[11px]"
                            >
                              <KeyRound className="mr-1 size-3" />
                              Update PW
                            </Button>
                          ) : null}
                        </div>
                      </td>
                      <td className="py-3 text-right">
                        <div className="flex justify-end gap-1.5">
                          {can("users", "EDIT") || can("employees", "EDIT") ? (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openEditDialog(row)}
                            >
                              <Pencil className="mr-1 size-3.5" />
                              Edit
                            </Button>
                          ) : null}
                          {can("users", "DELETE") ? (
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => setDeleteTarget(row)}
                            >
                              <Trash2 className="mr-1 size-3.5" />
                              Delete
                            </Button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <TablePagination
            page={page}
            pageSize={pageSize}
            totalItems={filtered.length}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        </CardContent>
      </Card>

      {/* Create / Edit Unified Employee + User Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingRow
                ? `Edit ${editingRow.employee.name}`
                : "Add Employee & Create Login"}
            </DialogTitle>
            <DialogDescription>
              Sets employee profile, department, targets, and login ID &amp;
              password in one step.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Employee Code</Label>
                <Input
                  value={employeeCode}
                  onChange={(e) => setEmployeeCode(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label>Full Name</Label>
                <Input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Suresh Raina"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Email</Label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="user@codeblaza.in"
                  required
                />
              </div>
              <div className="space-y-1">
                <Label>Phone</Label>
                <Input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Login Username (ID)</Label>
                <Input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. lead06"
                  required
                />
              </div>
              <div className="space-y-1">
                <Label>Login Password</Label>
                <div className="relative">
                  <Input
                    type={showFormPw ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pr-9"
                  />
                  <button
                    type="button"
                    onClick={() => setShowFormPw((v) => !v)}
                    className="absolute inset-y-0 right-2 flex items-center text-muted-foreground"
                  >
                    {showFormPw ? (
                      <EyeOff className="size-4" />
                    ) : (
                      <Eye className="size-4" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>System Role</Label>
                <Select
                  value={role}
                  onValueChange={(v) => setRole(v as CrmRole)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CRM_ROLES.map((r) => (
                      <SelectItem key={r} value={r}>
                        {CRM_ROLE_LABELS[r]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Department</Label>
                <Select
                  value={departmentId}
                  onValueChange={(v) => setDepartmentId(v ?? "dept-leadgen")}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {departments.map((d) => (
                      <SelectItem key={d.id} value={d.id}>
                        {d.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label>Designation</Label>
                <Select
                  value={designation}
                  onValueChange={(v) => setDesignation(v as EmployeeDesignation)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {EMPLOYEE_DESIGNATIONS.map((d) => (
                      <SelectItem key={d} value={d}>
                        {d}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Lead Target</Label>
                <Input
                  type="number"
                  min={1}
                  value={monthlyLeadTarget}
                  onChange={(e) => setMonthlyLeadTarget(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label>Call Target</Label>
                <Input
                  type="number"
                  min={1}
                  value={monthlyCallTarget}
                  onChange={(e) => setMonthlyCallTarget(e.target.value)}
                />
              </div>
            </div>

            {formError ? (
              <p className="text-xs text-destructive">{formError}</p>
            ) : null}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setFormOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">
                {editingRow ? "Save Changes" : "Create Employee & User"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Update Password Dialog */}
      <Dialog open={Boolean(pwTarget)} onOpenChange={(o) => !o && setPwTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update Password — @{pwTarget?.username}</DialogTitle>
            <DialogDescription>
              Set a new LocalStorage demo login password for {pwTarget?.fullName}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handlePasswordUpdate} className="space-y-3">
            <div className="space-y-1">
              <Label>New Password (min 4 chars)</Label>
              <div className="relative">
                <Input
                  type={showNewPw ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password"
                  required
                  minLength={4}
                  className="pr-9"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPw((v) => !v)}
                  className="absolute inset-y-0 right-2 flex items-center text-muted-foreground"
                >
                  {showNewPw ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setPwTarget(null)}
              >
                Cancel
              </Button>
              <Button type="submit">Update Password</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        variant="danger"
        title={`Delete ${deleteTarget?.employee.name}?`}
        description="This removes both the employee record and their login account from LocalStorage."
        confirmLabel="Delete"
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
}
