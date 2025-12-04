import { 
  Shield, 
  Pause, 
  Square, 
  Clock, 
  Zap,
  File,
  CheckCircle2,
  AlertTriangle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import type { Scan } from "@shared/schema";

interface ScanProgressCardProps {
  scan: Scan;
  onPause?: () => void;
  onCancel?: () => void;
}

function formatElapsedTime(startedAt: string): string {
  const start = new Date(startedAt).getTime();
  const now = Date.now();
  const elapsed = Math.floor((now - start) / 1000);
  
  const minutes = Math.floor(elapsed / 60);
  const seconds = elapsed % 60;
  
  if (minutes > 0) {
    return `${minutes}m ${seconds}s`;
  }
  return `${seconds}s`;
}

function formatSpeed(bytesPerSecond: number): string {
  if (bytesPerSecond === 0) return "0 KB/s";
  const kbps = bytesPerSecond / 1024;
  if (kbps > 1024) {
    return `${(kbps / 1024).toFixed(1)} MB/s`;
  }
  return `${kbps.toFixed(1)} KB/s`;
}

export function ScanProgressCard({ scan, onPause, onCancel }: ScanProgressCardProps) {
  const progress = scan.totalFiles > 0 
    ? Math.round((scan.scannedFiles / scan.totalFiles) * 100) 
    : 0;

  const isScanning = scan.status === "scanning";

  return (
    <Card className="w-full" data-testid="card-scan-progress">
      <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary/10">
            <Shield className="h-5 w-5 text-primary" />
          </div>
          <div>
            <CardTitle className="text-lg">Active Scan</CardTitle>
            <p className="text-sm text-muted-foreground">
              {isScanning ? "Scanning in progress..." : scan.status}
            </p>
          </div>
        </div>
        
        {isScanning && (
          <Badge variant="secondary" className="animate-pulse" data-testid="badge-scanning">
            Scanning
          </Badge>
        )}
      </CardHeader>
      
      <CardContent className="space-y-6">
        {scan.currentFile && isScanning && (
          <div className="flex items-center gap-2 rounded-md bg-muted p-3">
            <File className="h-4 w-4 text-muted-foreground flex-shrink-0" />
            <span className="truncate text-sm font-mono" data-testid="text-current-file">
              {scan.currentFile}
            </span>
          </div>
        )}

        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Progress</span>
            <span className="font-medium" data-testid="text-progress-percentage">{progress}%</span>
          </div>
          <Progress 
            value={progress} 
            className="h-2"
            data-testid="progress-scan"
          />
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="flex flex-col items-center rounded-md bg-muted/50 p-3">
            <File className="mb-1 h-4 w-4 text-muted-foreground" />
            <span className="text-lg font-semibold" data-testid="text-files-scanned">
              {scan.scannedFiles}/{scan.totalFiles}
            </span>
            <span className="text-xs text-muted-foreground">Files</span>
          </div>
          
          <div className="flex flex-col items-center rounded-md bg-muted/50 p-3">
            <AlertTriangle className="mb-1 h-4 w-4 text-destructive" />
            <span className="text-lg font-semibold" data-testid="text-threats-found">
              {scan.threatsFound}
            </span>
            <span className="text-xs text-muted-foreground">Threats</span>
          </div>
          
          <div className="flex flex-col items-center rounded-md bg-muted/50 p-3">
            <Clock className="mb-1 h-4 w-4 text-muted-foreground" />
            <span className="text-lg font-semibold" data-testid="text-elapsed-time">
              {formatElapsedTime(scan.startedAt)}
            </span>
            <span className="text-xs text-muted-foreground">Elapsed</span>
          </div>
          
          <div className="flex flex-col items-center rounded-md bg-muted/50 p-3">
            <Zap className="mb-1 h-4 w-4 text-chart-3" />
            <span className="text-lg font-semibold" data-testid="text-scan-speed">
              {formatSpeed(scan.scanSpeed)}
            </span>
            <span className="text-xs text-muted-foreground">Speed</span>
          </div>
        </div>

        {scan.files.length > 0 && (
          <div className="max-h-48 space-y-1 overflow-y-auto rounded-md border p-2">
            {scan.files.map((file) => (
              <div 
                key={file.id}
                className="flex items-center justify-between rounded-md p-2 text-sm hover:bg-muted/50"
                data-testid={`row-file-${file.id}`}
              >
                <span className="truncate flex-1 font-mono text-xs">{file.name}</span>
                {file.status === "clean" && (
                  <CheckCircle2 className="h-4 w-4 flex-shrink-0 text-chart-2" />
                )}
                {file.status === "threat" && (
                  <AlertTriangle className="h-4 w-4 flex-shrink-0 text-destructive" />
                )}
                {file.status === "scanning" && (
                  <div className="h-4 w-4 flex-shrink-0 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                )}
              </div>
            ))}
          </div>
        )}

        {isScanning && (onPause || onCancel) && (
          <div className="flex justify-end gap-2" data-testid="wrapper-scan-controls">
            {onPause && (
              <Button variant="outline" size="sm" onClick={onPause} data-testid="button-pause-scan" aria-label="Pause scan">
                <Pause className="mr-2 h-4 w-4" />
                Pause
              </Button>
            )}
            {onCancel && (
              <Button variant="destructive" size="sm" onClick={onCancel} data-testid="button-cancel-scan" aria-label="Cancel scan">
                <Square className="mr-2 h-4 w-4" />
                Cancel
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
