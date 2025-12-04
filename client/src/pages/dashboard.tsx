import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { 
  ScanSearch, 
  ArrowRight,
  AlertTriangle,
  Clock,
  CheckCircle2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { StatsCards } from "@/components/stats-cards";
import type { DashboardStats, ScanHistoryItem } from "@shared/schema";

function formatTimeAgo(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (seconds < 60) return "Just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

function getStatusBadge(status: string) {
  switch (status) {
    case "completed":
      return <Badge variant="secondary" className="bg-chart-2/10 text-chart-2">Completed</Badge>;
    case "scanning":
      return <Badge variant="secondary" className="animate-pulse">Scanning</Badge>;
    case "failed":
      return <Badge variant="destructive">Failed</Badge>;
    default:
      return <Badge variant="secondary">Pending</Badge>;
  }
}

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/stats"],
  });

  const { data: recentScans, isLoading: scansLoading } = useQuery<ScanHistoryItem[]>({
    queryKey: ["/api/scans/recent"],
  });

  const defaultStats: DashboardStats = {
    totalScans: 0,
    totalFilesScanned: 0,
    threatsDetected: 0,
    cleanFiles: 0,
    quarantinedFiles: 0,
    activeRules: 0,
  };

  return (
    <div className="flex-1 overflow-auto p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight" data-testid="text-page-title">
              Dashboard
            </h1>
            <p className="text-muted-foreground">
              Monitor your file scanning activity and security status
            </p>
          </div>
          <Link href="/scan">
            <Button data-testid="button-new-scan">
              <ScanSearch className="mr-2 h-4 w-4" />
              New Scan
            </Button>
          </Link>
        </div>

        <StatsCards stats={stats || defaultStats} isLoading={statsLoading} />

        <div className="grid gap-6 lg:grid-cols-2">
          <Card data-testid="card-recent-scans">
            <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
              <CardTitle className="text-lg">Recent Scans</CardTitle>
              <Link href="/history">
                <Button variant="ghost" size="sm" data-testid="button-view-all-scans">
                  View all
                  <ArrowRight className="ml-1 h-4 w-4" />
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              {scansLoading ? (
                <div className="space-y-4">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="flex items-center gap-4">
                      <Skeleton className="h-10 w-10 rounded-md" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-3 w-32" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : recentScans && recentScans.length > 0 ? (
                <div className="space-y-4">
                  {recentScans.slice(0, 5).map((scan) => (
                    <Link key={scan.id} href={`/scan/${scan.id}`}>
                      <div 
                        className="flex items-center gap-4 rounded-md p-3 hover-elevate active-elevate-2"
                        data-testid={`card-recent-scan-${scan.id}`}
                      >
                        <div className="flex h-10 w-10 items-center justify-center rounded-md bg-muted" data-testid={`icon-scan-status-${scan.id}`}>
                          {scan.threatsFound > 0 ? (
                            <AlertTriangle className="h-5 w-5 text-destructive" />
                          ) : (
                            <CheckCircle2 className="h-5 w-5 text-chart-2" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-medium" data-testid={`text-scan-files-${scan.id}`}>
                              {scan.totalFiles} file{scan.totalFiles !== 1 ? 's' : ''}
                            </span>
                            <span data-testid={`badge-scan-status-${scan.id}`}>{getStatusBadge(scan.status)}</span>
                          </div>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Clock className="h-3 w-3" />
                            <span data-testid={`text-scan-time-${scan.id}`}>{formatTimeAgo(scan.startedAt)}</span>
                            {scan.threatsFound > 0 && (
                              <span className="text-destructive" data-testid={`text-scan-threats-${scan.id}`}>
                                {scan.threatsFound} threat{scan.threatsFound !== 1 ? 's' : ''}
                              </span>
                            )}
                          </div>
                        </div>
                        <ArrowRight className="h-4 w-4 text-muted-foreground" />
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <ScanSearch className="mb-4 h-12 w-12 text-muted-foreground" />
                  <p className="font-medium">No scans yet</p>
                  <p className="text-sm text-muted-foreground mb-4">
                    Start your first scan to analyze files
                  </p>
                  <Link href="/scan">
                    <Button size="sm" data-testid="button-start-first-scan">
                      Start First Scan
                    </Button>
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>

          <Card data-testid="card-quick-actions">
            <CardHeader>
              <CardTitle className="text-lg">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Link href="/scan">
                <div className="flex items-center gap-4 rounded-md border p-4 hover-elevate active-elevate-2" data-testid="action-new-scan">
                  <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary/10">
                    <ScanSearch className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">New Scan</p>
                    <p className="text-sm text-muted-foreground">
                      Upload and scan files for threats
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-muted-foreground" />
                </div>
              </Link>
              
              <Link href="/quarantine">
                <div className="flex items-center gap-4 rounded-md border p-4 hover-elevate active-elevate-2" data-testid="action-quarantine">
                  <div className="flex h-10 w-10 items-center justify-center rounded-md bg-destructive/10">
                    <AlertTriangle className="h-5 w-5 text-destructive" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">Review Quarantine</p>
                    <p className="text-sm text-muted-foreground">
                      Manage quarantined files
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-muted-foreground" />
                </div>
              </Link>
              
              <Link href="/settings">
                <div className="flex items-center gap-4 rounded-md border p-4 hover-elevate active-elevate-2" data-testid="action-settings">
                  <div className="flex h-10 w-10 items-center justify-center rounded-md bg-chart-4/10">
                    <CheckCircle2 className="h-5 w-5 text-chart-4" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">Custom Rules</p>
                    <p className="text-sm text-muted-foreground">
                      Configure custom scanning rules
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-muted-foreground" />
                </div>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
