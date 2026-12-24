"use client";

import { useState } from "react";
import { Building2, CheckCircle2, Pencil, Plus, Trash2, Users } from "lucide-react";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { PageHeader } from "@/components/common/page-header";
import { StatCard } from "@/components/common/stat-card";
import { StatusBadge } from "@/components/common/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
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
import { Textarea } from "@/components/ui/textarea";
import { SEED_DEPARTMENTS, SEED_USERS } from "@/data/seed-v3";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { ensureCrmV3Bootstrapped } from "@/lib/storage/bootstrap";
import { CRM_V3_STORAGE_KEYS } from "@/lib/storage/keys";
import { readStorageJson, writeStorageJson } from "@/lib/storage/repository";
import { notifyCrm } from "@/stores/notification-store";
import type { CrmUserAccount, DepartmentRecord } from "@/types/v3";

export default function DepartmentsPage() {
  const { can } = useAuth();
  const [departments, setDepartments] = useState<readonly DepartmentRecord[]>(() => {
    ensureCrmV3Bootstrapped();
    return readStorageJson(CRM_V3_STORAGE_KEYS.departments, SEED_DEPARTMENTS).data;
  });
  const [users] = useState<readonly CrmUserAccount[]>(() => {
    ensureCrmV3Bootstrapped();
    return readStorageJson(CRM_V3_STORAGE_KEYS.users, SEED_USERS).data;
  });

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<DepartmentRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DepartmentRecord | null>(null);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [active, setActive] = useState<"ACTIVE" | "INACTIVE">("ACTIVE");

  function openCreate() {
    setEditing(null);
    setCode("");
    setName("");
    setDescription("");
    setActive("ACTIVE");
    setOpen(true);
  }

  function openEdit(dept: DepartmentRecord) {
    setEditing(dept);
    setCode(dept.code);
    setName(dept.name);
    setDescription(dept.description);
    setActive(dept.active ? "ACTIVE" : "INACTIVE");
    setOpen(true);
  }

  function handleSaveDepartment(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2 || code.trim().length < 2) return;
    const now = new Date().toISOString();

    if (editing) {
      const next = departments.map((d) =>
        d.id === editing.id
          ? {
              ...d,
              code: code.trim().toUpperCase(),
              name: name.trim(),
              description: description.trim() || d.description,
              active: active === "ACTIVE",
              updatedAt: now,
            }
          : d,
      );
      setDepartments(next);
      writeStorageJson(CRM_V3_STORAGE_KEYS.departments, next);
      notifyCrm({
        title: "Department Updated",
        message: `${name.trim()} updated.`,
        tone: "success",
        category: "employee",
      });
    } else {
      const nextDept: DepartmentRecord = {
        id: `dept-${Date.now()}`,
        code: code.trim().toUpperCase(),
        name: name.trim(),
        description: description.trim() || "CRM operational department",
        active: active === "ACTIVE",
        createdAt: now,
        updatedAt: now,
      };
      const next = [...departments, nextDept];
      setDepartments(next);
      writeStorageJson(CRM_V3_STORAGE_KEYS.departments, next);
      notifyCrm({
        title: "Department Created",
        message: `${nextDept.name} (${nextDept.code}) added.`,
        tone: "success",
        category: "employee",
      });
    }

    setOpen(false);
  }

  function handleDeleteDepartment() {
    if (!deleteTarget) return;
    const next = departments.filter((d) => d.id !== deleteTarget.id);
    setDepartments(next);
    writeStorageJson(CRM_V3_STORAGE_KEYS.departments, next);
    notifyCrm({
      title: "Department Deleted",
      message: `${deleteTarget.name} removed.`,
      tone: "warning",
      category: "employee",
    });
    setDeleteTarget(null);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Organization"
        title="Departments"
        description="Manage CRM operational departments and monitor staff distribution across roles."
        actions={
          can("departments", "CREATE") ? (
            <Button onClick={openCreate}>
              <Plus className="mr-1.5 size-4" />
              New Department
            </Button>
          ) : null
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          title="Total Departments"
          value={departments.length}
          tone="primary"
          icon={<Building2 className="size-4" />}
        />
        <StatCard
          title="Active Departments"
          value={departments.filter((d) => d.active).length}
          tone="success"
          icon={<CheckCircle2 className="size-4" />}
        />
        <StatCard
          title="Total Staff"
          value={users.length}
          tone="warning"
          icon={<Users className="size-4" />}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {departments.map((dept) => {
          const members = users.filter((u) => u.departmentId === dept.id);
          return (
            <Card key={dept.id}>
              <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
                <div>
                  <p className="font-mono text-xs text-muted-foreground">
                    {dept.code}
                  </p>
                  <CardTitle className="mt-0.5 text-base">{dept.name}</CardTitle>
                </div>
                <StatusBadge tone={dept.active ? "success" : "neutral"}>
                  {dept.active ? "Active" : "Inactive"}
                </StatusBadge>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-xs text-muted-foreground">{dept.description}</p>
                <div className="flex items-center justify-between border-t border-border pt-2.5 text-xs">
                  <span className="font-medium text-muted-foreground">
                    Assigned Staff: <strong className="text-foreground">{members.length}</strong>
                  </span>
                  <div className="flex gap-1.5">
                    {can("departments", "EDIT") ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openEdit(dept)}
                        className="h-7 px-2 text-xs"
                      >
                        <Pencil className="mr-1 size-3" />
                        Edit
                      </Button>
                    ) : null}
                    {can("departments", "DELETE") ? (
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => setDeleteTarget(dept)}
                        className="h-7 px-2 text-xs"
                      >
                        <Trash2 className="mr-1 size-3" />
                        Delete
                      </Button>
                    ) : null}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing ? `Edit ${editing.name}` : "Create Department"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveDepartment} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Department Code</Label>
                <Input
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="e.g. DEPT-SUP"
                  required
                />
              </div>
              <div className="space-y-1">
                <Label>Status</Label>
                <Select
                  value={active}
                  onValueChange={(v) => setActive(v as "ACTIVE" | "INACTIVE")}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ACTIVE">Active</SelectItem>
                    <SelectItem value="INACTIVE">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1">
              <Label>Department Name</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Customer Support"
                required
              />
            </div>
            <div className="space-y-1">
              <Label>Description</Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">
                {editing ? "Save Changes" : "Save Department"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        variant="danger"
        title={`Delete ${deleteTarget?.name}?`}
        description="Removes this department from LocalStorage."
        confirmLabel="Delete"
        onConfirm={handleDeleteDepartment}
      />
    </div>
  );
}
