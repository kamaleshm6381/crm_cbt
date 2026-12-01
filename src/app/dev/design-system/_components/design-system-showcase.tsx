"use client";

import { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  Activity,
  CheckCircle2,
  FolderSearch,
  Layers,
  Mail,
  Plus,
  ShieldAlert,
  Sparkles,
  Trash2,
} from "lucide-react";
import type { RowSelectionState } from "@tanstack/react-table";
import {
  ActionDropdown,
  ConfirmDialog,
  EmptyState,
  FilterDropdown,
  LoadingState,
  SearchInput,
  StatCard,
  StatusBadge,
} from "@/components/common";
import {
  createCrmColumnHelper,
  ReusableDataTable,
} from "@/components/data-table";
import {
  FormCheckbox,
  FormDatePicker,
  FormInput,
  FormSelect,
  FormTextarea,
} from "@/components/forms";
import {
  ContentCard,
  Divider,
  ResponsiveGrid,
  SectionHeader,
  Toolbar,
} from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { SelectOption, StatusTone } from "@/types";

const demoFormSchema = z.object({
  fullName: z.string().trim().min(2, "Enter at least 2 characters"),
  email: z.string().trim().pipe(z.email("Enter a valid email address")),
  category: z.string().min(1, "Select a category"),
  targetDate: z.string().min(1, "Select a date"),
  notes: z.string().max(160, "Keep notes under 160 characters"),
  accepted: z.boolean().refine((value) => value, {
    message: "Please confirm the checkbox",
  }),
});

type DemoFormValues = z.infer<typeof demoFormSchema>;

const categoryOptions: readonly SelectOption[] = [
  { label: "Design Token", value: "token" },
  { label: "Layout Primitive", value: "layout" },
  { label: "Interactive Control", value: "control" },
  { label: "Data Visualization", value: "chart" },
];

type SampleStatus = "ready" | "review" | "deprecated" | "draft" | "info";

interface ShowcaseItem {
  readonly id: string;
  readonly componentName: string;
  readonly category: string;
  readonly owner: string;
  readonly status: SampleStatus;
  readonly version: string;
}

const sampleItems: readonly ShowcaseItem[] = [
  {
    id: "cmp-1",
    componentName: "PageHeader",
    category: "Common",
    owner: "UI Platform",
    status: "ready",
    version: "v1.2",
  },
  {
    id: "cmp-2",
    componentName: "StatCard",
    category: "Common",
    owner: "UI Platform",
    status: "ready",
    version: "v1.1",
  },
  {
    id: "cmp-3",
    componentName: "ReusableDataTable",
    category: "Data Table",
    owner: "Core Systems",
    status: "review",
    version: "v1.0",
  },
  {
    id: "cmp-4",
    componentName: "FormDatePicker",
    category: "Forms",
    owner: "Core Systems",
    status: "info",
    version: "v1.0",
  },
  {
    id: "cmp-5",
    componentName: "ConfirmDialog",
    category: "Common",
    owner: "UI Platform",
    status: "ready",
    version: "v1.0",
  },
  {
    id: "cmp-6",
    componentName: "LegacyPanel",
    category: "Deprecated",
    owner: "Archive",
    status: "deprecated",
    version: "v0.8",
  },
  {
    id: "cmp-7",
    componentName: "ContentCard",
    category: "Layout",
    owner: "UI Platform",
    status: "draft",
    version: "v1.0",
  },
];

const statusToneMap: Record<SampleStatus, { label: string; tone: StatusTone }> =
  {
    ready: { label: "Ready", tone: "success" },
    review: { label: "In Review", tone: "warning" },
    deprecated: { label: "Deprecated", tone: "danger" },
    draft: { label: "Draft", tone: "neutral" },
    info: { label: "Beta", tone: "info" },
  };

const columnHelper = createCrmColumnHelper<ShowcaseItem>();

const showcaseColumns = columnHelper.columns([
  columnHelper.accessor("componentName", {
    header: "Component",
    cell: ({ getValue }) => (
      <span className="font-medium text-foreground">{getValue()}</span>
    ),
  }),
  columnHelper.accessor("category", {
    header: "Category",
    cell: ({ getValue }) => (
      <span className="text-muted-foreground">{getValue()}</span>
    ),
  }),
  columnHelper.accessor("owner", {
    header: "Owner",
  }),
  columnHelper.accessor("status", {
    header: "Status",
    cell: ({ getValue }) => {
      const meta = statusToneMap[getValue()];
      return (
        <StatusBadge tone={meta.tone} dot>
          {meta.label}
        </StatusBadge>
      );
    },
  }),
  columnHelper.accessor("version", {
    header: "Version",
    cell: ({ getValue }) => (
      <span className="font-mono text-xs text-muted-foreground">
        {getValue()}
      </span>
    ),
  }),
]);

export function DesignSystemShowcase() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<SampleStatus[]>([]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [tableLoading, setTableLoading] = useState(false);
  const [forceEmpty, setForceEmpty] = useState(false);
  const [lastEvent, setLastEvent] = useState<string>("Ready for interaction");
  const [standaloneSelect, setStandaloneSelect] = useState<string>("light");
  const [confirmOpen, setConfirmOpen] = useState(false);

  const form = useForm<DemoFormValues>({
    resolver: zodResolver(demoFormSchema),
    defaultValues: {
      fullName: "",
      email: "",
      category: "",
      targetDate: "",
      notes: "",
      accepted: false,
    },
  });

  const filteredItems = useMemo(() => {
    if (forceEmpty) {
      return [];
    }
    if (statusFilter.length === 0) {
      return sampleItems;
    }
    const allowed = new Set(statusFilter);
    return sampleItems.filter((item) => allowed.has(item.status));
  }, [forceEmpty, statusFilter]);

  const handleDemoSubmit = (values: DemoFormValues) => {
    setLastEvent(`Form submitted for ${values.fullName} (${values.category})`);
  };

  return (
    <div className="flex flex-col gap-8 pb-12">
      <section className="space-y-4">
        <SectionHeader
          title="Stat Cards"
          description="Responsive KPI containers with semantic trend indicators and skeleton fallback."
          actions={
            <Button
              variant="outline"
              size="sm"
              onClick={() => setTableLoading((prev) => !prev)}
            >
              {tableLoading ? "Show Loaded States" : "Toggle Loading States"}
            </Button>
          }
        />
        <ResponsiveGrid columns={4} gap="md">
          <StatCard
            label="Primary Metric"
            value="1,284"
            icon={<Layers className="size-5" />}
            tone="primary"
            trend={{ value: "+12.4%", direction: "up", label: "vs prior period" }}
            isLoading={tableLoading}
          />
          <StatCard
            label="Success Rate"
            value="98.6%"
            icon={<CheckCircle2 className="size-5" />}
            tone="success"
            trend={{ value: "+1.8%", direction: "up" }}
            description="Target met"
            isLoading={tableLoading}
          />
          <StatCard
            label="Pending Review"
            value="18"
            icon={<Activity className="size-5" />}
            tone="warning"
            trend={{ value: "0.0%", direction: "neutral" }}
            description="Unchanged today"
            isLoading={tableLoading}
          />
          <StatCard
            label="Error Budget"
            value="3"
            icon={<ShieldAlert className="size-5" />}
            tone="danger"
            trend={{ value: "-25%", direction: "down", label: "incidents" }}
            isLoading={tableLoading}
          />
        </ResponsiveGrid>
      </section>

      <Divider />

      <section className="space-y-4">
        <SectionHeader
          title="Buttons, Badges & Native Controls"
          description="Base UI + shadcn primitives styled with Code Blaza CRM semantic tokens."
        />
        <ResponsiveGrid columns={2} gap="md">
          <ContentCard
            title="Buttons & Status Badges"
            description="Variants, sizes, and the five semantic badge tones."
          >
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <Button>
                  <Plus className="size-4" />
                  Primary
                </Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="outline">Outline</Button>
                <Button variant="ghost">Ghost</Button>
                <Button variant="destructive">Danger</Button>
                <Button variant="link">Link Action</Button>
              </div>
              <Divider label="StatusBadge Tones" spacing="sm" />
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge tone="success" dot>
                  Success
                </StatusBadge>
                <StatusBadge tone="warning" dot>
                  Warning
                </StatusBadge>
                <StatusBadge tone="danger" dot>
                  Danger
                </StatusBadge>
                <StatusBadge tone="neutral">Neutral</StatusBadge>
                <StatusBadge tone="info" icon={<Sparkles className="size-3" />}>
                  Information
                </StatusBadge>
              </div>
            </div>
          </ContentCard>

          <ContentCard
            title="Standalone Inputs & Selects"
            description="Raw shadcn Input and Select alongside interactive controls."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="demo-raw-input"
                  className="text-xs font-medium text-foreground"
                >
                  Standard Input
                </label>
                <Input
                  id="demo-raw-input"
                  placeholder="Enter display title..."
                  className="h-9 bg-surface shadow-xs"
                />
              </div>
              <div className="space-y-1.5">
                <span className="text-xs font-medium text-foreground">
                  Standard Select
                </span>
                <Select
                  items={[
                    { label: "Light Theme", value: "light" },
                    { label: "Compact Density", value: "compact" },
                    { label: "Comfortable Density", value: "comfortable" },
                  ]}
                  value={standaloneSelect}
                  onValueChange={(value) => {
                    if (value) {
                      setStandaloneSelect(value);
                    }
                  }}
                >
                  <SelectTrigger className="h-9 w-full bg-surface shadow-xs">
                    <SelectValue placeholder="Choose option" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="light">Light Theme</SelectItem>
                    <SelectItem value="compact">Compact Density</SelectItem>
                    <SelectItem value="comfortable">
                      Comfortable Density
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </ContentCard>
        </ResponsiveGrid>
      </section>

      <Divider />

      <section className="space-y-4">
        <SectionHeader
          title="Form Components (React Hook Form + Zod)"
          description="Accessible FormInput, FormSelect, FormTextarea, FormDatePicker, and FormCheckbox."
          badge={<StatusBadge tone="neutral">{lastEvent}</StatusBadge>}
        />
        <ContentCard
          title="Sample Form Controls"
          description="Submit with empty fields to inspect inline Zod validation states."
        >
          <form
            onSubmit={form.handleSubmit(handleDemoSubmit)}
            className="space-y-4"
            noValidate
          >
            <ResponsiveGrid columns={2} gap="md">
              <FormInput
                control={form.control}
                name="fullName"
                label="Full Name"
                placeholder="Jordan Taylor"
                required
              />
              <FormInput
                control={form.control}
                name="email"
                label="Email Address"
                type="email"
                placeholder="jordan@example.com"
                startIcon={<Mail className="size-4" />}
                required
              />
              <FormSelect
                control={form.control}
                name="category"
                label="Component Category"
                options={categoryOptions}
                placeholder="Select category"
                required
              />
              <FormDatePicker
                control={form.control}
                name="targetDate"
                label="Target Date"
                required
              />
            </ResponsiveGrid>

            <FormTextarea
              control={form.control}
              name="notes"
              label="Notes"
              placeholder="Optional implementation notes..."
              maxLength={160}
              showCount
            />

            <FormCheckbox
              control={form.control}
              name="accepted"
              label="Confirm showcase form validation"
              description="Demonstrates accessible checkbox binding with React Hook Form."
              required
            />

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  form.reset();
                  setLastEvent("Form reset");
                }}
              >
                Reset
              </Button>
              <Button type="submit">Validate & Submit</Button>
            </div>
          </form>
        </ContentCard>
      </section>

      <Divider />

      <section className="space-y-4">
        <SectionHeader
          title="Toolbar, Filter, Actions & Dialogs"
          description="Composable filter bars, action menus, and async confirmation dialogs."
        />
        <Toolbar
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <ActionDropdown
                label="Quick Actions"
                onView={() => setLastEvent("Action: View clicked")}
                onEdit={() => setLastEvent("Action: Edit clicked")}
                onDelete={() => setConfirmOpen(true)}
                actions={[
                  {
                    id: "duplicate",
                    label: "Duplicate",
                    onClick: () => setLastEvent("Action: Duplicate clicked"),
                  },
                ]}
              />
              <ConfirmDialog
                trigger={
                  <Button variant="outline" size="sm">
                    <Trash2 className="size-3.5 text-danger" />
                    Danger Dialog
                  </Button>
                }
                variant="danger"
                title="Remove showcase entry?"
                description="Confirming simulates an async operation before automatically closing."
                confirmLabel="Confirm Delete"
                onConfirm={async () => {
                  await new Promise((resolve) => setTimeout(resolve, 400));
                  setLastEvent("Confirmed async delete action");
                }}
              />
              <ConfirmDialog
                open={confirmOpen}
                onOpenChange={setConfirmOpen}
                variant="danger"
                title="Confirm controlled action?"
                description="Opened programmatically from the ActionDropdown Delete item."
                confirmLabel="Proceed"
                onConfirm={() => {
                  setLastEvent("Confirmed controlled dialog");
                }}
              />
            </div>
          }
        >
          <SearchInput
            value={searchTerm}
            onValueChange={setSearchTerm}
            placeholder="Filter showcase table..."
            className="w-full sm:w-64"
          />
          <FilterDropdown
            label="Status"
            selectedValues={statusFilter}
            onChange={setStatusFilter}
            options={[
              { label: "Ready", value: "ready", count: 3 },
              { label: "In Review", value: "review", count: 1 },
              { label: "Beta", value: "info", count: 1 },
              { label: "Draft", value: "draft", count: 1 },
              { label: "Deprecated", value: "deprecated", count: 1 },
            ]}
          />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setForceEmpty((prev) => !prev)}
          >
            {forceEmpty ? "Restore Rows" : "Simulate Empty Table"}
          </Button>
        </Toolbar>

        <ReusableDataTable
          data={filteredItems}
          columns={showcaseColumns}
          getRowId={(row) => row.id}
          searchValue={searchTerm}
          onSearchChange={setSearchTerm}
          enableRowSelection
          rowSelection={rowSelection}
          onRowSelectionChange={setRowSelection}
          initialPageSize={5}
          pageSizeOptions={[5, 10, 20]}
          isLoading={tableLoading}
          onRowClick={(row) => setLastEvent(`Clicked row: ${row.componentName}`)}
          renderRowActions={(row) => (
            <ActionDropdown
              onView={() => setLastEvent(`View ${row.componentName}`)}
              onEdit={() => setLastEvent(`Edit ${row.componentName}`)}
              onDelete={() => setConfirmOpen(true)}
            />
          )}
          emptyTitle="No matching showcase components"
          emptyDescription="Adjust the search query or clear the active status filters."
          emptyAction={
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setForceEmpty(false);
                setStatusFilter([]);
                setSearchTerm("");
              }}
            >
              Reset Filters
            </Button>
          }
        />
      </section>

      <Divider />

      <section className="space-y-4">
        <SectionHeader
          title="Empty & Loading States"
          description="Consistent feedback patterns for zero-data views and async loading."
        />
        <ResponsiveGrid columns={2} gap="md">
          <EmptyState
            icon={<FolderSearch className="size-5" />}
            title="No records available"
            description="Use EmptyState across modules whenever a search or initial view has no items."
            action={<Button size="sm">Create Item</Button>}
            secondaryAction={
              <Button size="sm" variant="outline">
                Learn More
              </Button>
            }
          />
          <ContentCard
            title="Loading Variants"
            description="List and inline skeletons from LoadingState."
          >
            <div className="space-y-4">
              <LoadingState variant="list" count={2} />
              <LoadingState variant="inline" label="Refreshing data..." />
            </div>
          </ContentCard>
        </ResponsiveGrid>
      </section>
    </div>
  );
}
