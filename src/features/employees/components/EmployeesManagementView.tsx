"use client";

import { useMemo, useState } from "react";
import { BarChart3, Download, Plus, Target, Users } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { StatusBadge } from "@/components/common/status-badge";
import { Button } from "@/components/ui/button";
import { downloadCsvFile } from "@/lib/csv";
import { cn } from "@/lib/utils";
import { notifyCrm } from "@/stores/notification-store";
import { useEmployeeFilters } from "../hooks/useEmployeeFilters";
import { useEmployeePerformance } from "../hooks/useEmployeePerformance";
import { useEmployees } from "../hooks/useEmployees";
import type { EmployeeFormValues } from "../schemas/employee.schema";
import type { EmployeeRecord } from "../types/employee.types";
import { buildEmployeesCsv } from "../utils/employee.utils";
import { EmployeeDetailsDrawer } from "./EmployeeDetailsDrawer";
import { EmployeeFilters } from "./EmployeeFilters";
import { EmployeeFormDialog } from "./EmployeeFormDialog";
import { EmployeeOverview } from "./EmployeeOverview";
import { EmployeePerformance } from "./EmployeePerformance";
import { EmployeeTable } from "./EmployeeTable";
import { EmployeeTargets } from "./EmployeeTargets";

type WorkspaceTab = "directory" | "performance" | "targets";

export function EmployeesManagementView() {
  const {
    employees,
    enrichedEmployees,
    leads,
    calls,
    followUps,
    meetings,
    overviewStats,
    isLoading,
    getEmployeeActivity,
    createEmployee,
    updateEmployee,
    toggleEmployeeStatus,
    deleteEmployee,
    updateEmployeeTargets,
  } = useEmployees();

  const {
    filters,
    filteredRows,
    hasActiveFilters,
    setSearch,
    setStatuses,
    setDesignations,
    resetFilters,
  } = useEmployeeFilters(enrichedEmployees);

  const performance = useEmployeePerformance({
    employees,
    leads,
    calls,
    followUps,
    meetings,
  });

  const [activeTab, setActiveTab] = useState<WorkspaceTab>("directory");
  const [formDialogOpen, setFormDialogOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] =
    useState<EmployeeRecord | null>(null);
  const [selectedDetailId, setSelectedDetailId] = useState<string | null>(null);
  const [selectedTargetEmployeeId, setSelectedTargetEmployeeId] = useState<
    string | undefined
  >(undefined);

  const selectedDetailRow = useMemo(
    () =>
      selectedDetailId
        ? (enrichedEmployees.find(
            (item) => item.employee.id === selectedDetailId,
          ) ?? null)
        : null,
    [enrichedEmployees, selectedDetailId],
  );

  const selectedAssignedLeads = useMemo(
    () =>
      selectedDetailRow
        ? leads.filter(
            (lead) => lead.assignedEmployeeId === selectedDetailRow.employee.id,
          )
        : [],
    [leads, selectedDetailRow],
  );

  const selectedActivityHistory = useMemo(
    () =>
      selectedDetailRow ? getEmployeeActivity(selectedDetailRow.employee) : [],
    [getEmployeeActivity, selectedDetailRow],
  );

  const handleOpenAddModal = () => {
    setEditingEmployee(null);
    setFormDialogOpen(true);
  };

  const handleOpenEditModal = (employee: EmployeeRecord) => {
    setEditingEmployee(employee);
    setFormDialogOpen(true);
  };

  const handleFormSubmit = (values: EmployeeFormValues) => {
    if (editingEmployee) {
      updateEmployee(editingEmployee.id, values);
      return;
    }
    createEmployee(values);
  };

  const handleExportCsv = () => {
    if (filteredRows.length === 0) {
      notifyCrm({
        title: "Nothing to Export",
        message: "No employees matched your active filters for CSV export.",
        tone: "warning",
        category: "employee",
      });
      return;
    }

    const csv = buildEmployeesCsv(filteredRows);
    const stamp = new Date().toISOString().slice(0, 10);
    downloadCsvFile(`code-baza-employees-${stamp}.csv`, csv);

    notifyCrm({
      title: "Employees Exported",
      message: `Downloaded ${filteredRows.length} employee record${filteredRows.length === 1 ? "" : "s"} to CSV.`,
      tone: "success",
      category: "employee",
    });
  };

  const handleDeleteEmployee = (employeeId: string) => {
    deleteEmployee(employeeId);
    if (selectedDetailId === employeeId) {
      setSelectedDetailId(null);
    }
    if (selectedTargetEmployeeId === employeeId) {
      setSelectedTargetEmployeeId(undefined);
    }
  };

  const workspaceTabs: ReadonlyArray<{
    readonly id: WorkspaceTab;
    readonly label: string;
    readonly icon: typeof Users;
    readonly badge?: number | string;
  }> = [
    {
      id: "directory",
      label: "Employee Directory",
      icon: Users,
      badge: filteredRows.length,
    },
    {
      id: "performance",
      label: "Performance Analytics",
      icon: BarChart3,
      badge: `${performance.summary.avgTargetAchievementPct}%`,
    },
    {
      id: "targets",
      label: "Monthly Targets",
      icon: Target,
      badge: overviewStats.activeEmployees,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Workforce & Quotas"
        title="Employee Management"
        badge={
          <StatusBadge tone="info" size="sm">
            {overviewStats.totalEmployees} Employees
          </StatusBadge>
        }
        description="Manage CRM sales representatives, monitor real call and conversion performance, and configure monthly targets."
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Employee Management" },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleExportCsv}
              className="h-9 gap-1.5 bg-surface shadow-xs"
            >
              <Download className="size-3.5" aria-hidden="true" />
              <span>Export CSV</span>
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleOpenAddModal}
              className="h-9 gap-1.5 shadow-xs"
            >
              <Plus className="size-3.5" aria-hidden="true" />
              <span>Add Employee</span>
            </Button>
          </div>
        }
      />

      <EmployeeOverview
        stats={overviewStats}
        rows={enrichedEmployees}
        isLoading={isLoading}
      />

      <div
        role="tablist"
        aria-label="Employee management sections"
        className="flex flex-wrap items-center gap-2 border-b border-border pb-3"
      >
        {workspaceTabs.map((tab) => {
          const Icon = tab.icon;
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isSelected
                  ? "border-primary/30 bg-primary/10 text-primary shadow-xs"
                  : "border-border bg-surface text-muted-foreground hover:bg-surface-subtle hover:text-foreground",
              )}
            >
              <Icon className="size-3.5" aria-hidden="true" />
              <span>{tab.label}</span>
              {tab.badge !== undefined ? (
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums",
                    isSelected
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground",
                  )}
                >
                  {tab.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {activeTab === "directory" ? (
        <div className="space-y-4">
          <EmployeeFilters
            rows={enrichedEmployees}
            filteredCount={filteredRows.length}
            filters={filters}
            hasActiveFilters={hasActiveFilters}
            onSearchChange={setSearch}
            onStatusesChange={setStatuses}
            onDesignationsChange={setDesignations}
            onResetFilters={resetFilters}
          />

          <EmployeeTable
            rows={filteredRows}
            isLoading={isLoading}
            hasActiveFilters={hasActiveFilters}
            onViewDetails={(row) => setSelectedDetailId(row.employee.id)}
            onEditEmployee={handleOpenEditModal}
            onToggleStatus={toggleEmployeeStatus}
            onDeleteEmployee={handleDeleteEmployee}
            onResetFilters={resetFilters}
          />
        </div>
      ) : null}

      {activeTab === "performance" ? (
        <EmployeePerformance
          dateFilter={performance.dateFilter}
          onDateFilterChange={performance.setDateFilter}
          performanceRows={performance.performanceRows}
          summary={performance.summary}
          chartData={performance.chartData}
          onSelectEmployee={(row) => setSelectedDetailId(row.employee.id)}
        />
      ) : null}

      {activeTab === "targets" ? (
        <EmployeeTargets
          rows={enrichedEmployees}
          selectedEmployeeId={selectedTargetEmployeeId}
          onSelectEmployeeId={setSelectedTargetEmployeeId}
          onSaveTargets={updateEmployeeTargets}
        />
      ) : null}

      <EmployeeFormDialog
        open={formDialogOpen}
        onOpenChange={(open) => {
          setFormDialogOpen(open);
          if (!open) {
            setEditingEmployee(null);
          }
        }}
        employee={editingEmployee}
        existingEmployees={employees}
        onSubmit={handleFormSubmit}
      />

      <EmployeeDetailsDrawer
        open={Boolean(selectedDetailRow)}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedDetailId(null);
          }
        }}
        row={selectedDetailRow}
        assignedLeads={selectedAssignedLeads}
        activityHistory={selectedActivityHistory}
        onEditEmployee={handleOpenEditModal}
        onToggleStatus={toggleEmployeeStatus}
        onOpenTargets={(employeeId) => {
          setSelectedTargetEmployeeId(employeeId);
          setActiveTab("targets");
        }}
      />
    </div>
  );
}

