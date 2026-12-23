"use client";

import { useState, type CSSProperties } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  FileText,
  IndianRupee,
  LayoutDashboard,
  MapPin,
  PhoneCall,
  Plus,
  Search,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import {
  PageContainer,
  PageHeader,
  StatCard,
  StatusBadge,
} from "@/components/common";
import { ContentCard } from "@/components/layout/content-card";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

const geistPreviewVars = {
  "--font-body-sans": "var(--font-geist-sans)",
  "--font-heading-sans": "var(--font-geist-sans)",
  fontFamily: "var(--font-geist-sans), ui-sans-serif, system-ui, sans-serif",
} as CSSProperties;

const HEADING_SCALE = [
  {
    level: "H1 · Page Title",
    token: "text-2xl font-semibold tracking-[-0.02em] leading-8",
    spec: "24px / 600 / -0.02em",
    sample: "Client Management & Payment Schedule",
    className: "text-2xl font-semibold tracking-[-0.02em] leading-8 text-foreground",
  },
  {
    level: "H2 · Section Heading",
    token: "text-lg font-semibold tracking-[-0.015em] leading-7",
    spec: "18px / 600 / -0.015em",
    sample: "Active Quotation & Installment Overview",
    className: "text-lg font-semibold tracking-[-0.015em] leading-7 text-foreground",
  },
  {
    level: "H3 · Card / Modal Title",
    token: "text-base font-semibold tracking-[-0.01em] leading-6",
    spec: "16px / 600 / -0.01em",
    sample: "Record Installment Payment",
    className: "text-base font-semibold tracking-[-0.01em] leading-6 text-foreground",
  },
  {
    level: "H4 · Subsection / Group Header",
    token: "text-sm font-medium tracking-normal leading-5",
    spec: "14px / 500 / 0em",
    sample: "Yearly Renewal Reminder Rules",
    className: "text-sm font-medium leading-5 text-foreground",
  },
  {
    level: "Eyebrow · Metadata Label",
    token: "text-[11px] font-medium uppercase tracking-[0.06em] leading-4",
    spec: "11px / 500 / +0.06em",
    sample: "SALES & LEAD PIPELINE",
    className:
      "text-[11px] font-medium uppercase tracking-[0.06em] leading-4 text-muted-foreground",
  },
] as const;

const PREVIEW_ROWS = [
  {
    id: "LD-4092",
    invoiceNo: "INV-2026-0184",
    client: "Arjun Nair",
    company: "Kovai Precision Works",
    stage: "Milestone 2 · Development",
    dueDate: "28 Dec 2026",
    amount: "₹1,25,000",
    status: "Paid" as const,
    tone: "success" as const,
  },
  {
    id: "LD-4107",
    invoiceNo: "INV-2026-0191",
    client: "Meenakshi Sundaram",
    company: "Southstar Logistics Pvt Ltd",
    stage: "Monthly Installment 3/6",
    dueDate: "02 Jan 2027",
    amount: "₹48,500",
    status: "Pending" as const,
    tone: "warning" as const,
  },
  {
    id: "LD-4115",
    invoiceNo: "INV-2026-0172",
    client: "Rohan Deshmukh",
    company: "Vega MedTech Solutions",
    stage: "Annual AMC Renewal",
    dueDate: "14 Dec 2026",
    amount: "₹84,000",
    status: "Overdue" as const,
    tone: "danger" as const,
  },
  {
    id: "LD-4129",
    invoiceNo: "INV-2026-0198",
    client: "Priya Krishnan",
    company: "Bluecrest Foods India",
    stage: "Advance Payment",
    dueDate: "05 Jan 2027",
    amount: "₹2,10,000",
    status: "Partial" as const,
    tone: "info" as const,
  },
];

const SIDEBAR_GROUPS = [
  {
    section: "Core",
    items: [
      { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
      { id: "leads", label: "All Leads", icon: Users, badge: "128" },
      { id: "followup", label: "Follow-Up", icon: PhoneCall, badge: "14" },
      { id: "meetings", label: "Meeting Scheduled", icon: CalendarClock },
    ],
  },
  {
    section: "Client & Billing",
    items: [
      { id: "clients", label: "Client Management", icon: CheckCircle2 },
      { id: "payments", label: "Payment Dashboard", icon: CreditCard },
      { id: "locations", label: "Location Explorer", icon: MapPin },
    ],
  },
] as const;

export function TypographyPreviewView() {
  const [activeNav, setActiveNav] = useState<string>("leads");
  const [clientName, setClientName] = useState("Arjun Nair");
  const [pincode, setPincode] = useState("600001");
  const [searchTerm, setSearchTerm] = useState("INV-2026");

  return (
    <div
      style={geistPreviewVars}
      className="min-h-screen bg-background text-foreground antialiased"
    >
      <PageContainer maxWidth="2xl" spacing="default" className="pb-16">
        <PageHeader
          eyebrow="Stage 1 · Design Verification"
          title="Geist Typography System Preview"
          breadcrumbs={[
            { label: "CRM Workspace", href: "/" },
            { label: "Design System", href: "/dev/design-system" },
            { label: "Geist Typography Preview" },
          ]}
          badge={
            <StatusBadge tone="default" dot>
              Geist Sans + Geist Mono
            </StatusBadge>
          }
          actions={
            <Link
              href="/"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              <ArrowLeft className="size-3.5" />
              Back to CRM
            </Link>
          }
        />

        {/* Scope banner — confirms palette & existing layout tokens are untouched */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-5 py-3.5 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="inline-flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Sparkles className="size-4" />
            </span>
            <div>
              <p className="text-sm font-medium text-foreground">
                Isolated Typography Preview (Stage 1)
              </p>
              <p className="text-xs text-muted-foreground">
                Primary UI font: <code className="font-mono text-[11px]">Geist Sans</code> ·
                Technical &amp; ID font:{" "}
                <code className="font-mono text-[11px]">Geist Mono</code> · Existing Iris
                (#6C5DD3) &amp; Midnight (#11142D) palette preserved.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>Global migration pending review</span>
            <StatusBadge tone="info" size="sm">
              Stage 1 / 2
            </StatusBadge>
          </div>
        </div>

        {/* 7. Dashboard Statistics (existing StatCard + tabular-nums) */}
        <section aria-labelledby="preview-stats" className="space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <h2
                id="preview-stats"
                className="text-lg font-semibold tracking-[-0.015em] text-foreground"
              >
                1. Dashboard Statistics
              </h2>
              <p className="text-xs text-muted-foreground">
                Tabular numerals (<code className="font-mono text-[11px]">tabular-nums</code>)
                with balanced semi-bold metrics and clean hierarchy.
              </p>
            </div>
            <span className="font-mono text-[11px] text-muted-foreground">
              24px · font-semibold · tabular-nums
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Total Revenue Collected"
              value="₹18,45,200"
              icon={<IndianRupee />}
              tone="primary"
              trend={{ value: "+14.2%", direction: "up", label: "vs last month" }}
              description="Across 42 active client contracts"
            />
            <StatCard
              title="Outstanding Balance"
              value="₹4,12,800"
              icon={<CreditCard />}
              tone="default"
              trend={{ value: "11 due", direction: "neutral", label: "next 14 days" }}
              description="Scheduled monthly & milestone bills"
            />
            <StatCard
              title="Overdue Invoices"
              value="₹84,000"
              icon={<FileText />}
              tone="warning"
              trend={{ value: "3 accounts", direction: "down", label: "action required" }}
              description="Follow-up & renewal reminders active"
            />
            <StatCard
              title="Conversion Rate"
              value="31.8%"
              icon={<TrendingUp />}
              tone="success"
              trend={{ value: "+2.4%", direction: "up", label: "this quarter" }}
              description="28 leads converted into active clients"
            />
          </div>
        </section>

        {/* 1. Heading Hierarchy & 2. Body Text */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <ContentCard
            title="2. Heading Hierarchy"
            description="Restrained sizes and weights — clean visual separation without oversized or heavy display text."
            className="lg:col-span-7"
          >
            <div className="divide-y divide-border/80">
              {HEADING_SCALE.map((item) => (
                <div
                  key={item.level}
                  className="flex flex-col gap-1.5 py-3.5 first:pt-0 last:pb-0"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-primary">
                      {item.level}
                    </span>
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {item.spec}
                    </span>
                  </div>
                  <p className={item.className}>{item.sample}</p>
                  <p className="font-mono text-[11px] text-muted-foreground">
                    {item.token}
                  </p>
                </div>
              ))}
            </div>
          </ContentCard>

          <ContentCard
            title="3. Body Text & Geist Mono Identifiers"
            description="Geist Sans handles all prose and UI copy; Geist Mono is reserved strictly for IDs, reference codes, and technical fields."
            className="lg:col-span-5"
          >
            <div className="space-y-4">
              <div className="space-y-1.5 rounded-xl border border-border/80 bg-muted/30 p-3.5">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="font-medium text-foreground">Standard Body</span>
                  <span className="font-mono text-[11px]">14px · 400 · leading-6</span>
                </div>
                <p className="text-sm leading-6 text-foreground">
                  Once a lead is marked as Converted, all quotation terms, payment
                  installments, and yearly renewal dates transfer directly into Client
                  Management without losing prior call logs.
                </p>
              </div>

              <div className="space-y-1.5 rounded-xl border border-border/80 bg-muted/30 p-3.5">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="font-medium text-foreground">
                    Compact / Helper Copy
                  </span>
                  <span className="font-mono text-[11px]">13px / 12px · #808191</span>
                </div>
                <p className="text-[13px] leading-5 text-muted-foreground">
                  Installment totals must match the approved quotation amount before an
                  invoice can be issued.
                </p>
                <p className="text-xs leading-4 text-muted-foreground">
                  Reminder triggers run 30, 15, and 7 days prior to contract expiry.
                </p>
              </div>

              <div className="space-y-2 rounded-xl border border-border/80 bg-card p-3.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-foreground">
                    Geist Mono Scope (IDs &amp; Refs Only)
                  </span>
                  <span className="font-mono text-[11px] text-muted-foreground">
                    font-mono
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg bg-secondary/70 px-2.5 py-2">
                    <span className="block text-[11px] text-muted-foreground">
                      Lead ID
                    </span>
                    <span className="font-mono font-medium text-foreground">
                      #LD-4092
                    </span>
                  </div>
                  <div className="rounded-lg bg-secondary/70 px-2.5 py-2">
                    <span className="block text-[11px] text-muted-foreground">
                      Invoice No.
                    </span>
                    <span className="font-mono font-medium text-foreground">
                      INV-2026-0184
                    </span>
                  </div>
                  <div className="rounded-lg bg-secondary/70 px-2.5 py-2">
                    <span className="block text-[11px] text-muted-foreground">
                      UPI / UTR Ref
                    </span>
                    <span className="font-mono font-medium text-foreground">
                      UTR-91820471
                    </span>
                  </div>
                  <div className="rounded-lg bg-secondary/70 px-2.5 py-2">
                    <span className="block text-[11px] text-muted-foreground">
                      PIN Code
                    </span>
                    <span className="font-mono font-medium text-foreground">
                      600001
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </ContentCard>
        </div>

        {/* 3. Buttons & 4/5. Form Labels + Input Text */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <ContentCard
            title="4. Buttons & Action Controls"
            description="Medium weight (500) button labels with crisp 13px–14px sizing across variants."
            className="lg:col-span-5"
          >
            <div className="space-y-5">
              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground">
                  Variants (Existing Palette)
                </p>
                <div className="flex flex-wrap items-center gap-2.5">
                  <Button>
                    <Plus className="size-4" />
                    New Lead
                  </Button>
                  <Button variant="secondary">Save Draft</Button>
                  <Button variant="outline">Export PDF</Button>
                  <Button variant="ghost">Reset Filters</Button>
                  <Button variant="destructive">Mark Overdue</Button>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground">
                  Sizes &amp; Density
                </p>
                <div className="flex flex-wrap items-center gap-2.5">
                  <Button size="xs">Compact XS</Button>
                  <Button size="sm">Small Action</Button>
                  <Button size="default">Default CTA</Button>
                  <Button size="lg">Confirm Schedule</Button>
                </div>
              </div>

              <div className="space-y-2 rounded-xl border border-border/80 bg-muted/30 p-3.5">
                <p className="text-xs font-medium text-foreground">
                  Status Badges
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge tone="success" dot>
                    Paid
                  </StatusBadge>
                  <StatusBadge tone="warning" dot>
                    Pending
                  </StatusBadge>
                  <StatusBadge tone="danger" dot>
                    Overdue
                  </StatusBadge>
                  <StatusBadge tone="info" dot>
                    Follow-Up
                  </StatusBadge>
                  <StatusBadge tone="default" dot>
                    Converted
                  </StatusBadge>
                  <StatusBadge tone="neutral">Not Interested</StatusBadge>
                </div>
              </div>
            </div>
          </ContentCard>

          <ContentCard
            title="5 & 6. Form Labels & Input Text"
            description="Accessible 14px labels with muted field hints, crisp placeholder contrast, and monospace code inputs."
            className="lg:col-span-7"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="preview-client-name">
                  Client Full Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="preview-client-name"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Enter client name"
                />
                <p className="text-xs text-muted-foreground">
                  Transferred from approved lead record.
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="preview-pincode">Location PIN Code</Label>
                <Input
                  id="preview-pincode"
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  className="font-mono tracking-wide"
                  placeholder="6-digit PIN"
                />
                <p className="text-xs text-muted-foreground">
                  Uses Geist Mono for crisp numeric entry.
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="preview-search">Search Invoices or Leads</Label>
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="preview-search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-8 font-mono text-xs"
                    placeholder="Search INV-2026..."
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="preview-error">Quotation Amount (Validation)</Label>
                <Input
                  id="preview-error"
                  defaultValue="₹45,000"
                  aria-invalid="true"
                  className="tabular-nums"
                />
                <p className="text-xs text-destructive">
                  Installment sum must equal quotation total (₹1,25,000).
                </p>
              </div>
            </div>
          </ContentCard>
        </div>

        {/* 6 & 8. Table Rows + Sidebar Navigation Preview */}
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Sidebar Navigation Preview */}
          <ContentCard
            title="7. Sidebar Navigation"
            description="Existing #11142D midnight rail and #6C5DD3 active pill rendered with Geist Sans."
            className="xl:col-span-4"
          >
            <div className="rounded-2xl bg-[#11142D] p-3.5 text-white shadow-md">
              <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex size-8 items-center justify-center rounded-xl bg-[#6C5DD3] text-xs font-semibold tracking-tight text-white">
                    CB
                  </span>
                  <div>
                    <p className="text-[13px] font-semibold leading-4 tracking-tight text-white">
                      Code Baza CRM
                    </p>
                    <p className="font-mono text-[10px] leading-4 text-white/55">
                      v2.4 · ADMIN
                    </p>
                  </div>
                </div>
                <span className="rounded-md bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-white/75">
                  LIVE
                </span>
              </div>

              <div className="space-y-4">
                {SIDEBAR_GROUPS.map((group) => (
                  <div key={group.section} className="space-y-1">
                    <p className="px-2.5 text-[10px] font-medium uppercase tracking-[0.08em] text-white/45">
                      {group.section}
                    </p>
                    <div className="space-y-0.5">
                      {group.items.map((item) => {
                        const Icon = item.icon;
                        const isActive = activeNav === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setActiveNav(item.id)}
                            className={cn(
                              "flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-[13px] font-medium transition-colors",
                              isActive
                                ? "bg-[#6C5DD3] text-white shadow-sm"
                                : "text-white/72 hover:bg-white/6 hover:text-white",
                            )}
                          >
                            <span className="flex items-center gap-2.5">
                              <Icon className="size-4 shrink-0" />
                              <span>{item.label}</span>
                            </span>
                            {"badge" in item && item.badge ? (
                              <span
                                className={cn(
                                  "rounded-full px-2 py-0.5 font-mono text-[11px] tabular-nums",
                                  isActive
                                    ? "bg-white/20 text-white"
                                    : "bg-white/10 text-white/70",
                                )}
                              >
                                {item.badge}
                              </span>
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </ContentCard>

          {/* Data Table Rows Preview */}
          <ContentCard
            title="8. Data Table Rows"
            description="Geist Sans for client & stage names, Geist Mono for IDs/invoices, and tabular figures for amounts."
            className="xl:col-span-8"
          >
            <div className="rounded-xl border border-border">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40 hover:bg-muted/40">
                    <TableHead className="text-xs font-medium text-muted-foreground">
                      Lead / Invoice
                    </TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground">
                      Client &amp; Company
                    </TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground">
                      Payment Stage
                    </TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground">
                      Due Date
                    </TableHead>
                    <TableHead className="text-right text-xs font-medium text-muted-foreground">
                      Amount
                    </TableHead>
                    <TableHead className="text-right text-xs font-medium text-muted-foreground">
                      Status
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {PREVIEW_ROWS.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell>
                        <div className="space-y-0.5">
                          <p className="font-mono text-xs font-medium text-foreground">
                            {row.invoiceNo}
                          </p>
                          <p className="font-mono text-[11px] text-muted-foreground">
                            #{row.id}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-0.5">
                          <p className="text-sm font-medium text-foreground">
                            {row.client}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {row.company}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell className="text-[13px] text-foreground">
                        {row.stage}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {row.dueDate}
                      </TableCell>
                      <TableCell className="text-right font-medium tabular-nums text-foreground">
                        {row.amount}
                      </TableCell>
                      <TableCell className="text-right">
                        <StatusBadge tone={row.tone} size="sm" dot>
                          {row.status}
                        </StatusBadge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </ContentCard>
        </div>
      </PageContainer>
    </div>
  );
}
