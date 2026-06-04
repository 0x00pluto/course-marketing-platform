"use client";

import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { AppHeader } from "./app-header";
import { AppBreadcrumb } from "./app-breadcrumb";
import { ModuleSidebar } from "./module-sidebar";
import type { UserRole } from "@/lib/constants";

interface AppShellProps {
  children: React.ReactNode;
  user: { name: string; email: string; role: UserRole };
  activePersonaName?: string;
}

export function AppShell({
  children,
  user,
  activePersonaName,
}: AppShellProps) {
  return (
    <SidebarProvider>
      <ModuleSidebar role={user.role} />
      <SidebarInset>
        <AppHeader user={user} activePersonaName={activePersonaName} />
        <div className="flex flex-1 flex-col gap-4 p-6">
          <AppBreadcrumb role={user.role} />
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
