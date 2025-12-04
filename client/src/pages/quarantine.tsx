import { useQuery, useMutation } from "@tanstack/react-query";
import { 
  ShieldAlert, 
  Trash2, 
  RotateCcw, 
  Eye,
  AlertTriangle,
  Clock,
  FileWarning
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { QuarantineItem } from "@shared/schema";

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}

function getSeverityBadge(severity: string) {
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

export default function Quarantine() {
  const { toast } = useToast();

  const { data: items, isLoading } = useQuery<QuarantineItem[]>({
    queryKey: ["/api/quarantine"],
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/quarantine/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/quarantine"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      toast({
        title: "File deleted",
        description: "The quarantined file has been permanently deleted",
      });
    },
    onError: () => {
      toast({
        title: "Failed to delete",
        description: "Could not delete the quarantined file",
        variant: "destructive",
      });
    },
  });

  const restoreMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("POST", `/api/quarantine/${id}/restore`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/quarantine"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      toast({
        title: "File restored",
        description: "The file has been removed from quarantine",
      });
    },
    onError: () => {
      toast({
        title: "Failed to restore",
        description: "Could not restore the quarantined file",
        variant: "destructive",
      });
    },
  });

  return (
    <div className="flex-1 overflow-auto p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight" data-testid="text-page-title">
            Quarantine
          </h1>
          <p className="text-muted-foreground">
            Manage files that have been isolated due to detected threats
          </p>
        </div>

        {isLoading ? (
          <div className="grid gap-4 md:grid-cols-2">
            {[1, 2, 3, 4].map((i) => (
              <Card key={i}>
                <CardHeader>
                  <Skeleton className="h-5 w-48" />
                  <Skeleton className="h-4 w-32" />
                </CardHeader>
                <CardContent className="space-y-3">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-3/4" />
                </CardContent>
                <CardFooter>
                  <Skeleton className="h-9 w-20" />
                </CardFooter>
              </Card>
            ))}
          </div>
        ) : items && items.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2">
            {items.map((item) => (
              <Card 
                key={item.id} 
                className="opacity-90"
                data-testid={`card-quarantine-${item.id}`}
              >
                <CardHeader className="space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="line-clamp-1 text-base font-medium" data-testid={`text-filename-${item.id}`}>
                      {item.fileName}
                    </CardTitle>
                    {getSeverityBadge(item.threatSeverity)}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    <span>{formatDate(item.quarantinedAt)}</span>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center gap-2 rounded-md bg-destructive/10 p-3" data-testid={`alert-threat-${item.id}`}>
                    <AlertTriangle className="h-4 w-4 flex-shrink-0 text-destructive" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-destructive" data-testid={`text-threat-${item.id}`}>
                        {item.threatName}
                      </p>
                      <p className="text-xs text-muted-foreground line-clamp-2" data-testid={`text-threat-description-${item.id}`}>
                        {item.threatDescription}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div data-testid={`text-filesize-${item.id}`}>
                      <span className="text-muted-foreground">Size:</span>{" "}
                      <span className="font-mono">{formatFileSize(item.fileSize)}</span>
                    </div>
                    <div data-testid={`text-filetype-${item.id}`}>
                      <span className="text-muted-foreground">Type:</span>{" "}
                      <span className="font-mono">{item.fileType || "Unknown"}</span>
                    </div>
                    <div className="col-span-2" data-testid={`text-detected-by-${item.id}`}>
                      <span className="text-muted-foreground">Detected by:</span>{" "}
                      <span>{item.detectedBy}</span>
                    </div>
                  </div>
                </CardContent>
                <CardFooter className="flex justify-end gap-2">
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button 
                        variant="outline" 
                        size="sm"
                        data-testid={`button-restore-${item.id}`}
                      >
                        <RotateCcw className="mr-2 h-4 w-4" />
                        Restore
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Restore this file?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This will remove the file from quarantine. The file was flagged as a potential threat. 
                          Only restore if you're certain it's safe.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => restoreMutation.mutate(item.id)}
                          data-testid={`button-confirm-restore-${item.id}`}
                        >
                          Restore
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                  
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button 
                        variant="destructive" 
                        size="sm"
                        data-testid={`button-delete-${item.id}`}
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        Delete
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete this file?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This will permanently delete the quarantined file. This action cannot be undone.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => deleteMutation.mutate(item.id)}
                          className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          data-testid={`button-confirm-delete-${item.id}`}
                        >
                          Delete
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </CardFooter>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-chart-2/10">
                <ShieldAlert className="h-8 w-8 text-chart-2" />
              </div>
              <p className="text-lg font-medium">Quarantine is empty</p>
              <p className="text-sm text-muted-foreground">
                No files have been quarantined. Files detected as threats will appear here.
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
