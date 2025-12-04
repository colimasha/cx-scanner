import { useState, useCallback, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { ScanSearch, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { FileDropzone } from "@/components/file-dropzone";
import { ScanProgressCard } from "@/components/scan-progress-card";
import { ScanResultsTable } from "@/components/scan-results-table";
import { useToast } from "@/hooks/use-toast";
import { useWebSocket } from "@/hooks/use-websocket";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Scan, WSMessage } from "@shared/schema";

interface FileWithPreview {
  file: File;
  id: string;
}

export default function NewScan() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { subscribe } = useWebSocket();
  const [selectedFiles, setSelectedFiles] = useState<FileWithPreview[]>([]);
  const [activeScan, setActiveScan] = useState<Scan | null>(null);

  const startScanMutation = useMutation({
    mutationFn: async (files: File[]) => {
      const formData = new FormData();
      files.forEach((file) => {
        formData.append("files", file);
      });
      
      const response = await fetch("/api/scans", {
        method: "POST",
        body: formData,
      });
      
      if (!response.ok) {
        throw new Error("Failed to start scan");
      }
      
      return response.json() as Promise<Scan>;
    },
    onSuccess: (scan) => {
      setActiveScan(scan);
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/scans/recent"] });
      toast({
        title: "Scan started",
        description: `Scanning ${scan.totalFiles} file${scan.totalFiles !== 1 ? 's' : ''}...`,
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to start scan",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  useEffect(() => {
    const unsubscribe = subscribe((message: WSMessage) => {
      if (!activeScan) return;

      if (message.type === "scan_progress" && message.scanId === activeScan.id) {
        setActiveScan((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            scannedFiles: message.scannedFiles,
            currentFile: message.fileName,
            scanSpeed: message.scanSpeed,
            files: prev.files.map((f) =>
              f.id === message.fileId
                ? { ...f, status: "scanning" as const, progress: message.progress }
                : f
            ),
          };
        });
      }

      if (message.type === "file_complete" && message.scanId === activeScan.id) {
        setActiveScan((prev) => {
          if (!prev) return prev;
          const newThreats = message.status === "threat" ? prev.threatsFound + 1 : prev.threatsFound;
          const newClean = message.status === "clean" ? prev.cleanFiles + 1 : prev.cleanFiles;
          return {
            ...prev,
            threatsFound: newThreats,
            cleanFiles: newClean,
            files: prev.files.map((f) =>
              f.id === message.fileId
                ? {
                    ...f,
                    status: message.status,
                    threatName: message.threatName,
                    threatSeverity: message.threatSeverity,
                    threatDescription: message.threatDescription,
                    detectedBy: message.detectedBy,
                    progress: 100,
                  }
                : f
            ),
          };
        });
      }

      if (message.type === "scan_complete" && message.scanId === activeScan.id) {
        setActiveScan((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            status: message.status,
            threatsFound: message.threatsFound,
            cleanFiles: message.cleanFiles,
            completedAt: new Date().toISOString(),
          };
        });
        
        queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
        queryClient.invalidateQueries({ queryKey: ["/api/scans/recent"] });
        queryClient.invalidateQueries({ queryKey: ["/api/quarantine"] });
        
        toast({
          title: "Scan complete",
          description: message.threatsFound > 0
            ? `Found ${message.threatsFound} threat${message.threatsFound !== 1 ? 's' : ''}`
            : "No threats detected",
          variant: message.threatsFound > 0 ? "destructive" : "default",
        });
      }
    });

    return unsubscribe;
  }, [activeScan, subscribe, toast]);

  const handleFilesSelected = useCallback((files: File[]) => {
    const newFiles = files.map((file) => ({
      file,
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    }));
    setSelectedFiles((prev) => [...prev, ...newFiles]);
  }, []);

  const handleRemoveFile = useCallback((id: string) => {
    setSelectedFiles((prev) => prev.filter((f) => f.id !== id));
  }, []);

  const handleStartScan = () => {
    if (selectedFiles.length === 0) return;
    startScanMutation.mutate(selectedFiles.map((f) => f.file));
  };

  const handleNewScan = () => {
    setActiveScan(null);
    setSelectedFiles([]);
  };

  const isScanning = activeScan?.status === "scanning" || startScanMutation.isPending;
  const isCompleted = activeScan?.status === "completed" || activeScan?.status === "failed";

  return (
    <div className="flex-1 overflow-auto p-6 lg:p-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex items-center gap-4">
          <Button 
            variant="ghost" 
            size="icon"
            onClick={() => setLocation("/")}
            data-testid="button-back"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-3xl font-semibold tracking-tight" data-testid="text-page-title">
              {isCompleted ? "Scan Results" : "New Scan"}
            </h1>
            <p className="text-muted-foreground">
              {isCompleted 
                ? "Review the scan results below" 
                : "Upload files to scan for threats and security issues"}
            </p>
          </div>
        </div>

        {!activeScan && (
          <Card data-testid="card-upload">
            <CardHeader>
              <CardTitle>Upload Files</CardTitle>
              <CardDescription>
                Drag and drop files or click to browse. All file types are supported.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <FileDropzone
                onFilesSelected={handleFilesSelected}
                selectedFiles={selectedFiles}
                onRemoveFile={handleRemoveFile}
                disabled={isScanning}
              />

              {selectedFiles.length > 0 && (
                <div className="flex justify-end" data-testid="wrapper-scan-action">
                  <Button
                    onClick={handleStartScan}
                    disabled={isScanning}
                    data-testid="button-start-scan"
                    aria-label={`Start scan for ${selectedFiles.length} file${selectedFiles.length !== 1 ? 's' : ''}`}
                  >
                    {startScanMutation.isPending ? (
                      <>
                        <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" data-testid="spinner-starting" />
                        Starting...
                      </>
                    ) : (
                      <>
                        <ScanSearch className="mr-2 h-4 w-4" />
                        Start Scan ({selectedFiles.length} file{selectedFiles.length !== 1 ? 's' : ''})
                      </>
                    )}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {activeScan && !isCompleted && (
          <ScanProgressCard
            scan={activeScan}
            onCancel={() => {
              setActiveScan(null);
              setSelectedFiles([]);
            }}
          />
        )}

        {activeScan && isCompleted && (
          <div className="space-y-6">
            <Card data-testid="card-scan-summary">
              <CardHeader>
                <CardTitle>Scan Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="flex flex-col items-center rounded-md bg-muted/50 p-4">
                    <span className="text-2xl font-bold" data-testid="text-total-files">
                      {activeScan.totalFiles}
                    </span>
                    <span className="text-sm text-muted-foreground">Total Files</span>
                  </div>
                  <div className="flex flex-col items-center rounded-md bg-chart-2/10 p-4">
                    <span className="text-2xl font-bold text-chart-2" data-testid="text-clean-files">
                      {activeScan.cleanFiles}
                    </span>
                    <span className="text-sm text-muted-foreground">Clean</span>
                  </div>
                  <div className="flex flex-col items-center rounded-md bg-destructive/10 p-4">
                    <span className="text-2xl font-bold text-destructive" data-testid="text-threats-detected">
                      {activeScan.threatsFound}
                    </span>
                    <span className="text-sm text-muted-foreground">Threats</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card data-testid="card-file-results">
              <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
                <CardTitle>Detailed Results</CardTitle>
                <Button variant="outline" onClick={handleNewScan} data-testid="button-new-scan">
                  <ScanSearch className="mr-2 h-4 w-4" />
                  New Scan
                </Button>
              </CardHeader>
              <CardContent>
                <ScanResultsTable files={activeScan.files} />
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
