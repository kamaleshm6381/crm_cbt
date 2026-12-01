"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft, UserPlus } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { StatusBadge } from "@/components/common/status-badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { notifyCrm } from "@/stores/notification-store";
import { useLeadsManagement } from "../hooks/use-leads-management";
import type { LeadManagementFormValues } from "../schemas/lead.schema";
import { LeadFormContent } from "./LeadFormDialog";

export function NewLeadFormView() {
  const router = useRouter();
  const { leads, employees, addLead } = useLeadsManagement();

  const handleCancel = () => {
    router.push("/admin/call-management");
  };

  const handleSubmit = (values: LeadManagementFormValues) => {
    addLead(values);
    notifyCrm({
      title: "Lead Created",
      message: `${values.businessName} was registered and moved directly to Call Management for initial calling.`,
      tone: "success",
      category: "lead_crud",
    });
    router.push("/admin/call-management");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Sales & Lead Management"
        title="Create New Lead"
        badge={
          <StatusBadge tone="info" size="sm">
            <UserPlus className="mr-1 size-3.5" />
            Registration Form
          </StatusBadge>
        }
        description="Register a new prospective business lead into the CRM. Newly created leads move directly to Call Management for initial outbound calling."
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Sales & Lead Management", href: "/admin/call-management" },
          { label: "New Lead" },
        ]}
        actions={
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleCancel}
            className="h-9 gap-1.5 bg-surface shadow-xs"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span>Back to Call Management</span>
          </Button>
        }
      />

      <Card className="border border-border bg-card shadow-xs">
        <CardHeader className="border-b border-border/80 px-6 py-4">
          <CardTitle className="text-base font-semibold text-foreground">
            Lead Details & Requirements
          </CardTitle>
          <CardDescription className="text-xs text-muted-foreground">
            Complete the fields below to register the lead. Contact Person is optional.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-6 sm:p-8">
          <LeadFormContent
            existingLeads={leads}
            employees={employees}
            onCancel={handleCancel}
            onSubmit={handleSubmit}
          />
        </CardContent>
      </Card>
    </div>
  );
}
