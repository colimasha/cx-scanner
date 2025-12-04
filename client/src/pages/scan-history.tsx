import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { 
  History, 
  Search, 
  Filter,
  Download,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Clock,
  XCircle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { ScanHistoryItem } from "@shared/schema";

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString("en-US", {
    month: "short",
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
  
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes}m ${remainingSeconds}s`;
}

function getStatusIcon(status: string) {
  switch (status) {
    case "completed":
      return <CheckCircle2 className="h-5 w-5 text-chart-2" />;
    case "scanning":
      return <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />;
    case "failed":
      return <XCircle className="h-5 w-5 text-destructive" />;
    default:
      return <Clock className="h-5 w-5 text-muted-foreground" />;
  }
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

export default function ScanHistory() {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const { data: scans, isLoading } = useQuery<ScanHistoryItem[]>({
    queryKey: ["/api/scans"],
  });

  const filteredScans = (scans || []).filter((scan) => {
    if (statusFilter !== "all" && scan.status !== statusFilter) return false;
    return true;
  });

  const handleExport = () => {
    if (!scans) return;
    
    const data = JSON.stringify(scans, null, 2);
    const blob = new Blob([data], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `scan-history-${new Date().toISOString().split("T")[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex-1 overflow-auto p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight" data-testid="text-page-title">
              Scan History
            </h1>
            <p className="text-muted-foreground">
              View and manage your previous scans
            </p>
          </div>
        </div>

        <Card data-testid="card-filters">
          <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
            <div className="relative flex-1" data-testid="wrapper-search">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search scans..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
                data-testid="input-search"
                aria-label="Search scans"
              />
            </div>
            <div className="flex items-center gap-2" data-testid="wrapper-filters">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[140px]" data-testid="select-status" aria-label="Filter by status">
                  <Filter className="mr-2 h-4 w-4" />
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent data-testid="select-status-content">
                  <SelectItem value="all" data-testid="option-status-all">All Status</SelectItem>
                  <SelectItem value="completed" data-testid="option-status-completed">Completed</SelectItem>
                  <SelectItem value="scanning" data-testid="option-status-scanning">Scanning</SelectItem>
                  <SelectItem value="failed" data-testid="option-status-failed">Failed</SelectItem>
                  <SelectItem value="pending" data-testid="option-status-pending">Pending</SelectItem>
                </SelectContent>
              </Select>
              <Button 
                variant="outline" 
                onClick={handleExport}
                disabled={!scans || scans.length === 0}
                data-testid="button-export"
                aria-label="Export scan history"
              >
                <Download className="mr-2 h-4 w-4" />
                Export
              </Button>
            </div>
          </CardContent>
        </Card>

        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <Card key={i}>
                <CardContent className="flex items-center gap-4 p-4">
                  <Skeleton className="h-12 w-12 rounded-md" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-48" />
                  </div>
                  <Skeleton className="h-8 w-20" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : filteredScans.length > 0 ? (
          <div className="space-y-3">
            {filteredScans.map((scan) => (
              <Link key={scan.id} href={`/scan/${scan.id}`}>
                <Card 
                  className="hover-elevate active-elevate-2"
                  data-testid={`card-scan-${scan.id}`}
                >
                  <CardContent className="flex items-center gap-4 p-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-md bg-muted" data-testid={`icon-status-${scan.id}`}>
                      {getStatusIcon(scan.status)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium" data-testid={`text-file-count-${scan.id}`}>
                          {scan.totalFiles} file{scan.totalFiles !== 1 ? 's' : ''}
                        </span>
                        <span data-testid={`badge-status-${scan.id}`}>{getStatusBadge(scan.status)}</span>
                        {scan.threatsFound > 0 && (
                          <Badge variant="destructive" className="gap-1" data-testid={`badge-threats-${scan.id}`}>
                            <AlertTriangle className="h-3 w-3" />
                            {scan.threatsFound} threat{scan.threatsFound !== 1 ? 's' : ''}
                          </Badge>
                        )}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                        <span data-testid={`text-date-${scan.id}`}>{formatDate(scan.startedAt)}</span>
                        <span className="flex items-center gap-1" data-testid={`text-duration-${scan.id}`}>
                          <Clock className="h-3 w-3" />
                          {formatDuration(scan.startedAt, scan.completedAt)}
                        </span>
                        <span className="flex items-center gap-1" data-testid={`text-clean-${scan.id}`}>
                          <CheckCircle2 className="h-3 w-3 text-chart-2" />
                          {scan.cleanFiles} clean
                        </span>
                      </div>
                    </div>
                    <ArrowRight className="h-5 w-5 flex-shrink-0 text-muted-foreground" />
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <History className="mb-4 h-12 w-12 text-muted-foreground" />
              <p className="text-lg font-medium">No scan history</p>
              <p className="text-sm text-muted-foreground mb-4">
                {statusFilter !== "all" 
                  ? "No scans match your filter criteria"
                  : "Your scan history will appear here"}
              </p>
              <Link href="/scan">
                <Button data-testid="button-start-scan">
                  Start a Scan
                </Button>
              </Link>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
