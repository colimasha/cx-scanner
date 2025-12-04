import { Switch, Route } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import { SidebarProvider, SidebarTrigger, SidebarInset } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import Dashboard from "@/pages/dashboard";
import NewScan from "@/pages/new-scan";
import ScanHistory from "@/pages/scan-history";
import ScanDetails from "@/pages/scan-details";
import Quarantine from "@/pages/quarantine";
import Settings from "@/pages/settings";
import NotFound from "@/pages/not-found";
import type { DashboardStats, QuarantineItem, Scan } from "@shared/schema";

function AppContent() {
  const { data: stats } = useQuery<DashboardStats>({
    queryKey: ["/api/stats"],
  });

  const { data: quarantine } = useQuery<QuarantineItem[]>({
    queryKey: ["/api/quarantine"],
  });

  const { data: scans } = useQuery<Scan[]>({
    queryKey: ["/api/scans"],
  });

  const activeScans = scans?.filter(s => s.status === "scanning").length || 0;
  const quarantinedCount = quarantine?.length || 0;

  const sidebarStyle = {
    "--sidebar-width": "17rem",
    "--sidebar-width-icon": "4rem",
  };

  return (
    <SidebarProvider style={sidebarStyle as React.CSSProperties}>
      <div className="flex h-screen w-full">
        <AppSidebar stats={{ activeScans, quarantined: quarantinedCount }} />
        <SidebarInset className="flex flex-col flex-1 overflow-hidden">
          <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b px-4">
            <SidebarTrigger data-testid="button-sidebar-toggle" />
            <ThemeToggle />
          </header>
          <Switch>
            <Route path="/" component={Dashboard} />
            <Route path="/scan" component={NewScan} />
            <Route path="/scan/:id" component={ScanDetails} />
            <Route path="/history" component={ScanHistory} />
            <Route path="/quarantine" component={Quarantine} />
            <Route path="/settings" component={Settings} />
            <Route component={NotFound} />
          </Switch>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}

function App() {
  return (
    <ThemeProvider defaultTheme="light" storageKey="cx-scanner-theme">
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster />
          <AppContent />
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;
