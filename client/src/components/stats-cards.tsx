import { 
  ScanSearch, 
  Shield, 
  AlertTriangle, 
  CheckCircle2,
  ShieldAlert,
  Settings
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { DashboardStats } from "@shared/schema";

interface StatsCardsProps {
  stats: DashboardStats;
  isLoading?: boolean;
}

const statConfigs = [
  {
    key: "totalScans" as const,
    title: "Total Scans",
    icon: ScanSearch,
    iconClass: "text-chart-1",
    bgClass: "bg-chart-1/10",
  },
  {
    key: "totalFilesScanned" as const,
    title: "Files Scanned",
    icon: Shield,
    iconClass: "text-primary",
    bgClass: "bg-primary/10",
  },
  {
    key: "threatsDetected" as const,
    title: "Threats Detected",
    icon: AlertTriangle,
    iconClass: "text-destructive",
    bgClass: "bg-destructive/10",
  },
  {
    key: "cleanFiles" as const,
    title: "Clean Files",
    icon: CheckCircle2,
    iconClass: "text-chart-2",
    bgClass: "bg-chart-2/10",
  },
  {
    key: "quarantinedFiles" as const,
    title: "Quarantined",
    icon: ShieldAlert,
    iconClass: "text-chart-5",
    bgClass: "bg-chart-5/10",
  },
  {
    key: "activeRules" as const,
    title: "Active Rules",
    icon: Settings,
    iconClass: "text-chart-4",
    bgClass: "bg-chart-4/10",
  },
];

export function StatsCards({ stats, isLoading }: StatsCardsProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {statConfigs.map((config) => {
        const Icon = config.icon;
        const value = stats[config.key];
        
        return (
          <Card key={config.key} data-testid={`card-stat-${config.key}`}>
            <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground" data-testid={`title-stat-${config.key}`}>
                {config.title}
              </CardTitle>
              <div className={`flex h-8 w-8 items-center justify-center rounded-md ${config.bgClass}`} data-testid={`icon-stat-${config.key}`}>
                <Icon className={`h-4 w-4 ${config.iconClass}`} />
              </div>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="h-9 w-20 animate-pulse rounded-md bg-muted" data-testid={`skeleton-stat-${config.key}`} />
              ) : (
                <div className="text-3xl font-bold" data-testid={`text-stat-${config.key}`}>
                  {value.toLocaleString()}
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
