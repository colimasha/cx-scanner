import { 
  CheckCircle2, 
  AlertTriangle, 
  XCircle,
  Eye,
  ShieldAlert,
  Download,
  ChevronDown,
  ChevronUp
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import type { ScannedFile } from "@shared/schema";

interface ScanResultsTableProps {
  files: ScannedFile[];
  onViewDetails?: (file: ScannedFile) => void;
  onQuarantine?: (file: ScannedFile) => void;
}

function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}

function getStatusIcon(status: string) {
  switch (status) {
    case "clean":
      return <CheckCircle2 className="h-4 w-4 text-chart-2" />;
    case "threat":
      return <AlertTriangle className="h-4 w-4 text-destructive" />;
    case "error":
      return <XCircle className="h-4 w-4 text-muted-foreground" />;
    default:
      return null;
  }
}

function getStatusBadge(status: string) {
  switch (status) {
    case "clean":
      return <Badge variant="secondary" className="bg-chart-2/10 text-chart-2">Clean</Badge>;
    case "threat":
      return <Badge variant="destructive">Threat</Badge>;
    case "error":
      return <Badge variant="secondary">Error</Badge>;
    case "scanning":
      return <Badge variant="secondary" className="animate-pulse">Scanning</Badge>;
    default:
      return <Badge variant="secondary">Pending</Badge>;
  }
}

function getSeverityBadge(severity?: string) {
  if (!severity) return null;
  
  const colors: Record<string, string> = {
    low: "bg-chart-3/10 text-chart-3",
    medium: "bg-chart-3/20 text-chart-3",
    high: "bg-destructive/20 text-destructive",
    critical: "bg-destructive text-destructive-foreground",
  };
  
  return (
    <Badge variant="secondary" className={colors[severity] || ""}>
      {severity.charAt(0).toUpperCase() + severity.slice(1)}
    </Badge>
  );
}

export function ScanResultsTable({ files, onViewDetails, onQuarantine }: ScanResultsTableProps) {
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  const toggleRow = (id: string) => {
    setExpandedRows((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  if (files.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <CheckCircle2 className="mb-4 h-12 w-12 text-muted-foreground" />
        <p className="text-lg font-medium">No files scanned yet</p>
        <p className="text-sm text-muted-foreground">
          Upload files to start scanning
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-md border">
      <Table data-testid="table-scan-results">
        <TableHeader>
          <TableRow>
            <TableHead className="w-8"></TableHead>
            <TableHead data-testid="th-filename">File Name</TableHead>
            <TableHead className="hidden sm:table-cell" data-testid="th-size">Size</TableHead>
            <TableHead data-testid="th-status">Status</TableHead>
            <TableHead className="hidden md:table-cell" data-testid="th-threat">Threat</TableHead>
            <TableHead className="text-right" data-testid="th-actions">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {files.map((file) => (
            <Collapsible key={file.id} open={expandedRows.has(file.id)} asChild>
              <>
                <TableRow 
                  className="cursor-pointer"
                  data-testid={`row-result-${file.id}`}
                >
                  <TableCell data-testid={`cell-expand-${file.id}`}>
                    <CollapsibleTrigger asChild>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-6 w-6"
                        onClick={() => toggleRow(file.id)}
                        data-testid={`button-expand-${file.id}`}
                        aria-label={expandedRows.has(file.id) ? "Collapse details" : "Expand details"}
                      >
                        {expandedRows.has(file.id) ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </Button>
                    </CollapsibleTrigger>
                  </TableCell>
                  <TableCell data-testid={`cell-filename-${file.id}`}>
                    <div className="flex items-center gap-2">
                      <span data-testid={`icon-status-${file.id}`}>{getStatusIcon(file.status)}</span>
                      <span className="truncate font-mono text-sm" data-testid={`text-filename-${file.id}`}>
                        {file.name}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell text-muted-foreground" data-testid={`cell-size-${file.id}`}>
                    {formatFileSize(file.size)}
                  </TableCell>
                  <TableCell data-testid={`cell-status-${file.id}`}>
                    <span data-testid={`badge-status-${file.id}`}>{getStatusBadge(file.status)}</span>
                  </TableCell>
                  <TableCell className="hidden md:table-cell" data-testid={`cell-threat-${file.id}`}>
                    {file.threatName ? (
                      <div className="flex items-center gap-2">
                        <span className="text-sm" data-testid={`text-threat-name-${file.id}`}>{file.threatName}</span>
                        <span data-testid={`badge-severity-${file.id}`}>{getSeverityBadge(file.threatSeverity)}</span>
                      </div>
                    ) : (
                      <span className="text-muted-foreground" data-testid={`text-no-threat-${file.id}`}>-</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right" data-testid={`cell-actions-${file.id}`}>
                    <div className="flex items-center justify-end gap-1">
                      {onViewDetails && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => onViewDetails(file)}
                          data-testid={`button-view-${file.id}`}
                          aria-label="View details"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      )}
                      {file.status === "threat" && onQuarantine && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => onQuarantine(file)}
                          data-testid={`button-quarantine-${file.id}`}
                          aria-label="Quarantine file"
                        >
                          <ShieldAlert className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
                <CollapsibleContent asChild>
                  <TableRow className="bg-muted/30">
                    <TableCell colSpan={6} className="p-4">
                      <div className="grid gap-4 md:grid-cols-2">
                        <div>
                          <p className="text-xs font-medium text-muted-foreground mb-1">File Details</p>
                          <div className="space-y-1 text-sm">
                            <p><span className="text-muted-foreground">Type:</span> {file.type || "Unknown"}</p>
                            <p><span className="text-muted-foreground">Size:</span> {formatFileSize(file.size)}</p>
                            {file.scannedAt && (
                              <p><span className="text-muted-foreground">Scanned:</span> {new Date(file.scannedAt).toLocaleString()}</p>
                            )}
                          </div>
                        </div>
                        {file.status === "threat" && (
                          <div>
                            <p className="text-xs font-medium text-muted-foreground mb-1">Threat Details</p>
                            <div className="space-y-1 text-sm">
                              <p><span className="text-muted-foreground">Name:</span> {file.threatName}</p>
                              <p><span className="text-muted-foreground">Severity:</span> {file.threatSeverity}</p>
                              <p><span className="text-muted-foreground">Detected by:</span> {file.detectedBy}</p>
                              {file.threatDescription && (
                                <p><span className="text-muted-foreground">Description:</span> {file.threatDescription}</p>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                </CollapsibleContent>
              </>
            </Collapsible>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
