import { useCallback, useState } from "react";
import { Upload, X, File, FileText, FileImage, FileArchive, FileCode } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface FileWithPreview {
  file: File;
  id: string;
}

interface FileDropzoneProps {
  onFilesSelected: (files: File[]) => void;
  selectedFiles: FileWithPreview[];
  onRemoveFile: (id: string) => void;
  disabled?: boolean;
}

function getFileIcon(type: string) {
  if (type.startsWith("image/")) return FileImage;
  if (type.startsWith("text/")) return FileText;
  if (type.includes("zip") || type.includes("rar") || type.includes("tar") || type.includes("gz")) return FileArchive;
  if (type.includes("javascript") || type.includes("python") || type.includes("java") || type.includes("html") || type.includes("css")) return FileCode;
  return File;
}

function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}

export function FileDropzone({ 
  onFilesSelected, 
  selectedFiles, 
  onRemoveFile,
  disabled = false 
}: FileDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    if (!disabled) {
      setIsDragging(true);
    }
  }, [disabled]);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      onFilesSelected(files);
    }
  }, [onFilesSelected, disabled]);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      onFilesSelected(files);
    }
    e.target.value = "";
  }, [onFilesSelected]);

  return (
    <div className="space-y-4">
      <div
        className={cn(
          "relative flex min-h-[300px] cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed p-8 transition-colors",
          isDragging 
            ? "border-primary bg-primary/5" 
            : "border-muted-foreground/25 hover:border-muted-foreground/50",
          disabled && "cursor-not-allowed opacity-50"
        )}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => !disabled && document.getElementById("file-input")?.click()}
        data-testid="dropzone-upload"
      >
        <input
          id="file-input"
          type="file"
          multiple
          className="hidden"
          onChange={handleFileInput}
          disabled={disabled}
          data-testid="input-file"
        />
        
        <div className={cn(
          "flex h-16 w-16 items-center justify-center rounded-full transition-colors",
          isDragging ? "bg-primary/10" : "bg-muted"
        )}>
          <Upload className={cn(
            "h-8 w-8 transition-colors",
            isDragging ? "text-primary" : "text-muted-foreground"
          )} />
        </div>
        
        <p className="mt-4 text-lg font-medium" data-testid="text-dropzone-primary">
          {isDragging ? "Release to upload" : "Drop files to scan"}
        </p>
        <p className="mt-1 text-sm text-muted-foreground" data-testid="text-dropzone-secondary">
          or click to browse
        </p>
        <p className="mt-4 text-xs text-muted-foreground">
          Supports any file type up to 100MB
        </p>
      </div>

      {selectedFiles.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-medium text-muted-foreground">
            {selectedFiles.length} file{selectedFiles.length !== 1 ? 's' : ''} selected
          </p>
          <div className="grid gap-2 md:grid-cols-2">
            {selectedFiles.map((item) => {
              const Icon = getFileIcon(item.file.type);
              return (
                <Card 
                  key={item.id} 
                  className="flex items-center gap-3 p-3"
                  data-testid={`card-file-${item.id}`}
                >
                  <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-md bg-muted" data-testid={`icon-file-${item.id}`}>
                    <Icon className="h-5 w-5 text-muted-foreground" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium" data-testid={`text-filename-${item.id}`}>
                      {item.file.name}
                    </p>
                    <p className="text-xs text-muted-foreground" data-testid={`text-filesize-${item.id}`}>
                      {formatFileSize(item.file.size)}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveFile(item.id);
                    }}
                    disabled={disabled}
                    data-testid={`button-remove-file-${item.id}`}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </Card>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
