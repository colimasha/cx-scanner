import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation, useParams, Link } from "wouter";
import { 
  ArrowLeft, 
  CheckCircle2, 
  AlertTriangle, 
  Clock,
  Download,
  FileText
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ScanResultsTable } from "@/components/scan-results-table";
import { ScanProgressCard } from "@/components/scan-progress-card";
import { useWebSocket } from "@/hooks/use-websocket";
import { queryClient } from "@/lib/queryClient";
import type { Scan, WSMessage } from "@shared/schema";

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDuration(startedAt: string, completedAt?: string): string {
  const start = new Date(startedAt).getTime();
  const end = completedAt ? new Date(completedAt).getTime() : Date.now();
  const seconds = Math.floor((end - start) / 1000);
  
  if (seconds < 60) return `${seconds} seconds`;
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes}m ${remainingSeconds}s`;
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

export default function ScanDetails() {
  const params = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const { subscribe } = useWebSocket();

  const { data: scan, isLoading, refetch } = useQuery<Scan>({
    queryKey: ["/api/scans", params.id],
  });

  useEffect(() => {
    if (!params.id) return;

    const unsubscribe = subscribe((message: WSMessage) => {
      if (
        (message.type === "scan_progress" || 
         message.type === "file_complete" || 
         message.type === "scan_complete") &&
        message.scanId === params.id
      ) {
        refetch();
      }
    });

    return unsubscribe;
  }, [params.id, subscribe, refetch]);

  const handleExport = () => {
    if (!scan) return;
    
    const data = JSON.stringify(scan, null, 2);
    const blob = new Blob([data], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `scan-report-${scan.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (isLoading) {
    return (
      <div className="flex-1 overflow-auto p-6 lg:p-8">
        <div className="mx-auto max-w-4xl space-y-6">
          <div className="flex items-center gap-4">
            <Skeleton className="h-9 w-9" />
            <div className="space-y-2">
              <Skeleton className="h-8 w-48" />
              <Skeleton className="h-4 w-64" />
            </div>
          </div>
          <Card>
            <CardContent className="p-6">
              <div className="grid gap-4 sm:grid-cols-3">
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-24 w-full" />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (!scan) {
    return (
      <div className="flex-1 overflow-auto p-6 lg:p-8">
        <div className="mx-auto max-w-4xl">
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <FileText className="mb-4 h-12 w-12 text-muted-foreground" />
              <p className="text-lg font-medium">Scan not found</p>
              <p className="text-sm text-muted-foreground mb-4">
                The requested scan could not be found
              </p>
              <Link href="/history">
                <Button>View Scan History</Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const isScanning = scan.status === "scanning";
  const isCompleted = scan.status === "completed" || scan.status === "failed";

  return (
    <div className="flex-1 overflow-auto p-6 lg:p-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex items-center gap-4">
          <Button 
            variant="ghost" 
            size="icon"
            onClick={() => setLocation("/history")}
            data-testid="button-back"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight" data-testid="text-page-title">
                Scan Details
              </h1>
              {getStatusBadge(scan.status)}
            </div>
            <p className="text-muted-foreground">
              Started {formatDate(scan.startedAt)}
            </p>
          </div>
          {isCompleted && (
            <Button variant="outline" onClick={handleExport} data-testid="button-export" aria-label="Export scan report">
              <Download className="mr-2 h-4 w-4" />
              Export Report
            </Button>
          )}
        </div>

        {isScanning && (
          <ScanProgressCard scan={scan} />
        )}

        {isCompleted && (
          <>
            <Card data-testid="card-scan-summary">
              <CardHeader>
                <CardTitle>Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 sm:grid-cols-4">
                  <div className="flex flex-col items-center rounded-md bg-muted/50 p-4">
                    <span className="text-2xl font-bold" data-testid="text-total-files">
                      {scan.totalFiles}
                    </span>
                    <span className="text-sm text-muted-foreground">Total Files</span>
                  </div>
                  <div className="flex flex-col items-center rounded-md bg-chart-2/10 p-4">
                    <CheckCircle2 className="mb-1 h-5 w-5 text-chart-2" />
                    <span className="text-2xl font-bold text-chart-2" data-testid="text-clean-files">
                      {scan.cleanFiles}
                    </span>
                    <span className="text-sm text-muted-foreground">Clean</span>
                  </div>
                  <div className="flex flex-col items-center rounded-md bg-destructive/10 p-4">
                    <AlertTriangle className="mb-1 h-5 w-5 text-destructive" />
                    <span className="text-2xl font-bold text-destructive" data-testid="text-threats">
                      {scan.threatsFound}
                    </span>
                    <span className="text-sm text-muted-foreground">Threats</span>
                  </div>
                  <div className="flex flex-col items-center rounded-md bg-muted/50 p-4">
                    <Clock className="mb-1 h-5 w-5 text-muted-foreground" />
                    <span className="text-lg font-bold" data-testid="text-duration">
                      {formatDuration(scan.startedAt, scan.completedAt)}
                    </span>
                    <span className="text-sm text-muted-foreground">Duration</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card data-testid="card-file-results">
              <CardHeader>
                <CardTitle>File Results</CardTitle>
              </CardHeader>
              <CardContent>
                <ScanResultsTable files={scan.files} />
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </div>
  );
}
