import { Link, useLocation } from "wouter";
import { 
  LayoutDashboard, 
  ScanSearch, 
  History, 
  ShieldAlert, 
  Settings,
  Shield
} from "lucide-react";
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
  SidebarFooter,
} from "@/components/ui/sidebar";
import { Badge } from "@/components/ui/badge";

const navigationItems = [
  {
    title: "Dashboard",
    url: "/",
    icon: LayoutDashboard,
  },
  {
    title: "New Scan",
    url: "/scan",
    icon: ScanSearch,
  },
  {
    title: "Scan History",
    url: "/history",
    icon: History,
  },
  {
    title: "Quarantine",
    url: "/quarantine",
    icon: ShieldAlert,
  },
  {
    title: "Settings",
    url: "/settings",
    icon: Settings,
  },
];

interface AppSidebarProps {
  stats?: {
    activeScans: number;
    quarantined: number;
  };
}

export function AppSidebar({ stats }: AppSidebarProps) {
  const [location] = useLocation();

  return (
    <Sidebar>
      <SidebarHeader className="p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary">
            <Shield className="h-6 w-6 text-primary-foreground" />
          </div>
          <div className="flex flex-col">
            <span className="text-lg font-semibold" data-testid="text-app-title">CX Scanner</span>
            <span className="text-xs text-muted-foreground">Security Engine</span>
          </div>
        </div>
      </SidebarHeader>
      
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navigationItems.map((item) => {
                const isActive = location === item.url || 
                  (item.url !== "/" && location.startsWith(item.url));
                return (
                  <SidebarMenuItem key={item.title} data-testid={`menuitem-${item.title.toLowerCase().replace(/\s/g, '-')}`}>
                    <SidebarMenuButton 
                      asChild 
                      isActive={isActive}
                      data-testid={`button-nav-${item.title.toLowerCase().replace(/\s/g, '-')}`}
                    >
                      <Link href={item.url} data-testid={`link-nav-${item.title.toLowerCase().replace(/\s/g, '-')}`}>
                        <item.icon className="h-4 w-4" />
                        <span data-testid={`text-nav-${item.title.toLowerCase().replace(/\s/g, '-')}`}>{item.title}</span>
                        {item.title === "Quarantine" && stats?.quarantined && stats.quarantined > 0 && (
                          <Badge 
                            variant="destructive" 
                            className="ml-auto"
                            data-testid="badge-quarantine-count"
                          >
                            {stats.quarantined}
                          </Badge>
                        )}
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-4">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <div className="h-2 w-2 rounded-full bg-chart-2" data-testid="status-engine-indicator" />
          <span>Engine Active</span>
        </div>
        {stats?.activeScans !== undefined && stats.activeScans > 0 && (
          <div className="mt-2 text-xs text-muted-foreground" data-testid="text-active-scans">
            {stats.activeScans} scan{stats.activeScans !== 1 ? 's' : ''} in progress
          </div>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}
