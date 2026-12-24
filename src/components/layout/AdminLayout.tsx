"use client";

import { useState, type ReactNode } from "react";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { PageContainer } from "@/components/common/page-container";
import { adminProfilePlaceholder } from "@/config/admin-navigation";
import { CRM_ROLE_LABELS } from "@/config/permissions";
import { AuthGuard } from "@/features/auth/components/AuthGuard";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { GlobalClientBillingSetupDialog } from "@/features/clients/components/GlobalClientBillingSetupDialog";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/stores/ui-store";
import { AdminSidebar } from "./AdminSidebar";
import { AdminTopbar } from "./AdminTopbar";
import { MobileSidebar } from "./MobileSidebar";

export interface AdminLayoutProps {
  readonly children: ReactNode;
}

export function AdminLayout({ children }: AdminLayoutProps) {
  const sidebarCollapsed = useUiStore((state) => state.sidebarCollapsed);
  const mobileSidebarOpen = useUiStore((state) => state.mobileSidebarOpen);
  const toggleSidebar = useUiStore((state) => state.toggleSidebar);
  const setMobileSidebarOpen = useUiStore(
    (state) => state.setMobileSidebarOpen,
  );

  const { session, logout } = useAuth();
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);

  const currentUser = session
    ? {
        name: session.fullName,
        email: session.email,
        role: CRM_ROLE_LABELS[session.role],
        initials: session.initials,
      }
    : adminProfilePlaceholder;

  return (
    <AuthGuard>
      <div className="min-h-screen w-full overflow-x-clip bg-background text-foreground">
        <AdminSidebar
          collapsed={sidebarCollapsed}
          user={currentUser}
          onLogout={() => setLogoutDialogOpen(true)}
        />

        <MobileSidebar
          open={mobileSidebarOpen}
          onOpenChange={setMobileSidebarOpen}
          user={currentUser}
          onLogout={() => setLogoutDialogOpen(true)}
        />

        <div
          className={cn(
            "flex min-h-screen min-w-0 flex-1 flex-col transition-[padding-left] duration-200 ease-in-out",
            sidebarCollapsed ? "md:pl-[5.75rem]" : "md:pl-[17.5rem]",
          )}
        >
          <AdminTopbar
            sidebarCollapsed={sidebarCollapsed}
            onToggleSidebar={toggleSidebar}
            onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
            user={currentUser}
            onLogout={() => setLogoutDialogOpen(true)}
          />

          <main className="flex-1 bg-transparent">
            <PageContainer maxWidth="2xl" className="pt-2.5 pb-6">
              {children}
            </PageContainer>
          </main>
        </div>

        <ConfirmDialog
          open={logoutDialogOpen}
          onOpenChange={setLogoutDialogOpen}
          variant="danger"
          title="Sign out of Screw CRM?"
          description="Your LocalStorage workspace data will be preserved. You will be redirected to the login screen."
          confirmLabel="Logout"
          onConfirm={() => {
            setLogoutDialogOpen(false);
            logout();
          }}
        />

        <GlobalClientBillingSetupDialog />
      </div>
    </AuthGuard>
  );
}
