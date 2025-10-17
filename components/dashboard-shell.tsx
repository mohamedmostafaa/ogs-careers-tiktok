"use client"

import React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarSeparator,
  SidebarFooter,
  SidebarInset,
  SidebarTrigger,
  SidebarRail,
} from "@/components/ui/sidebar"
import {
  LayoutDashboard,
  Briefcase,
  Users,
  Bell,
  BarChart3,
  User as UserIcon,
  PlusSquare,
  ClipboardList,
} from "lucide-react"

type Role = "employer" | "candidate"

type NavItem = {
  href: string
  label: string
  icon: React.ComponentType<{ className?: string }>
}

function roleNav(role: Role): NavItem[] {
  if (role === "employer") {
    return [
      { href: "/employer/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/jobs/my-jobs", label: "My Jobs", icon: Briefcase },
      { href: "/jobs/new", label: "Post Job", icon: PlusSquare },
      { href: "/employer/applications", label: "Applications", icon: Users },
      { href: "/employer/analytics", label: "Analytics", icon: BarChart3 },
      { href: "/notifications", label: "Notifications", icon: Bell },
    ]
  }

  return [
    { href: "/candidate/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/candidate/profile", label: "Profile", icon: UserIcon },
    { href: "/candidate/applications", label: "My Applications", icon: ClipboardList },
    { href: "/jobs", label: "Browse Jobs", icon: Briefcase },
    { href: "/notifications", label: "Notifications", icon: Bell },
  ]
}

export function DashboardShell({ role, children }: { role: Role; children: React.ReactNode }) {
  const pathname = usePathname()
  const items = roleNav(role)

  const isActive = (href: string) => {
    return pathname === href || pathname.startsWith(href + "/")
  }

  return (
    <SidebarProvider defaultOpen>
      <Sidebar collapsible="icon" variant="inset">
        <SidebarRail />
        <SidebarHeader>
          <div className="px-2 py-1">
            <span className="font-semibold text-sm">OGS Careers</span>
          </div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Navigation</SidebarGroupLabel>
            <SidebarMenu>
              {items.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton asChild isActive={isActive(item.href)}>
                    <Link href={item.href}>
                      <item.icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroup>
          <SidebarSeparator />
        </SidebarContent>
        <SidebarFooter className="text-xs text-muted-foreground">
          <div className="px-2">Press ⌘/Ctrl+B to toggle</div>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <div className="border-b h-12 flex items-center gap-2 px-3 md:px-4">
          <SidebarTrigger />
          <span className="text-sm text-muted-foreground">Dashboard</span>
        </div>
        {children}
      </SidebarInset>
    </SidebarProvider>
  )
}