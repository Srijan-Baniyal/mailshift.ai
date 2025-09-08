"use client";

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter
} from "@/components/ui/sidebar";

import {
  Inbox,
  User,
  LogOut,
  MessageSquare,
  Send,
  Trash2,
  AlertTriangle,
} from "lucide-react";

import { useClerk } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";

interface MenuItem {
  title: string;
  url: string;
  icon: any;
  isActive: boolean;
  key: string;
}

const menuItems: MenuItem[] = [
  {
    title: "Inbox",
    url: "/dashboard",
    icon: Inbox,
    isActive: true,
    key: "inbox",
  },
  {
    title: "Sent",
    url: "/dashboard",
    icon: Send,
    isActive: false,
    key: "sent",
  },
  {
    title: "Trash",
    url: "/dashboard",
    icon: Trash2,
    isActive: false,
    key: "trash",
  },
  {
    title: "Spam",
    url: "/dashboard",
    icon: AlertTriangle,
    isActive: false,
    key: "spam",
  },
  {
    title:"AI Dashboard",
    url: "/dashboard",
    icon: MessageSquare,
    isActive: false,
    key: "ai",
  }
];

interface AppSidebarProps {
  activeTab?: string;
  onTabChange?: (tab: string) => void;
}

export function AppSidebar({ activeTab = "inbox", onTabChange }: AppSidebarProps) {
  const clerk = useClerk();

  return (
    <Sidebar>
      <SidebarHeader className="border-b p-4">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
            <Inbox className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-semibold">MailShift</h1>
            <p className="text-xs text-muted-foreground">Gmail Analytics</p>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Main</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton 
                    asChild 
                    isActive={item.key === activeTab}
                  >
                    <button 
                      className="flex items-center space-x-2 w-full"
                      onClick={() => onTabChange?.(item.key)}
                    >
                      <item.icon className="w-4 h-4" />
                      <span>{item.title}</span>
                    </button>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

      </SidebarContent>

      <SidebarFooter className="border-t p-4">
        <div className="space-y-3">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-muted rounded-full flex items-center justify-center">
              <User className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">
                {clerk.user?.fullName || "User"}
              </p>
              <p className="text-xs text-muted-foreground truncate">
                {clerk.user?.primaryEmailAddress?.emailAddress}
              </p>
            </div>
          </div>
          
          <Button
            variant="outline"
            size="sm"
            className="w-full justify-start"
            onClick={() => clerk.signOut()}
          >
            <LogOut className="w-4 h-4 mr-2" />
            Sign Out
          </Button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}