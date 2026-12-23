"use client";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  adminBrand,
  adminProfilePlaceholder,
  type AdminUserSummary,
} from "@/config/admin-navigation";
import { AdminBrand, AdminNavList } from "./AdminSidebar";
import { UserProfile } from "./UserProfile";

export interface MobileSidebarProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly user?: AdminUserSummary;
  readonly onLogout?: () => void;
}

export function MobileSidebar({
  open,
  onOpenChange,
  user = adminProfilePlaceholder,
  onLogout,
}: MobileSidebarProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="left"
        showCloseButton
        data-mobile-sidebar="true"
        className="no-scrollbar w-72 max-w-[85vw] gap-0 border-r border-white/10 bg-sidebar p-0 text-sidebar-foreground md:hidden"
      >
        <SheetTitle className="sr-only">{adminBrand.name} Navigation</SheetTitle>
        <SheetDescription className="sr-only">
          Main administrative navigation drawer
        </SheetDescription>
        <AdminBrand />
        <AdminNavList onNavigate={() => onOpenChange(false)} />
        <UserProfile
          user={user}
          onLogout={() => {
            onOpenChange(false);
            onLogout?.();
          }}
        />
      </SheetContent>
    </Sheet>
  );
}

