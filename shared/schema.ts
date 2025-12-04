import { z } from "zod";

// Scan status enum
export const ScanStatus = {
  PENDING: "pending",
  SCANNING: "scanning",
  COMPLETED: "completed",
  FAILED: "failed",
} as const;

export type ScanStatusType = typeof ScanStatus[keyof typeof ScanStatus];

// File status enum
export const FileStatus = {
  PENDING: "pending",
  SCANNING: "scanning",
  CLEAN: "clean",
  THREAT: "threat",
  ERROR: "error",
} as const;

export type FileStatusType = typeof FileStatus[keyof typeof FileStatus];

// Threat severity enum
export const ThreatSeverity = {
  LOW: "low",
  MEDIUM: "medium",
  HIGH: "high",
  CRITICAL: "critical",
} as const;

export type ThreatSeverityType = typeof ThreatSeverity[keyof typeof ThreatSeverity];

// Custom rule types
export const RuleType = {
  FILE_TYPE: "file_type",
  FILE_SIZE: "file_size",
  FILE_NAME: "file_name",
  CONTENT_PATTERN: "content_pattern",
} as const;

export type RuleTypeValue = typeof RuleType[keyof typeof RuleType];

// Scanned file schema
export const scannedFileSchema = z.object({
  id: z.string(),
  scanId: z.string(),
  name: z.string(),
  size: z.number(),
  type: z.string(),
  status: z.enum(["pending", "scanning", "clean", "threat", "error"]),
  threatName: z.string().optional(),
  threatSeverity: z.enum(["low", "medium", "high", "critical"]).optional(),
  threatDescription: z.string().optional(),
  detectedBy: z.string().optional(),
  scannedAt: z.string().optional(),
  progress: z.number().default(0),
});

export type ScannedFile = z.infer<typeof scannedFileSchema>;

// Scan schema
export const scanSchema = z.object({
  id: z.string(),
  status: z.enum(["pending", "scanning", "completed", "failed"]),
  totalFiles: z.number(),
  scannedFiles: z.number(),
  threatsFound: z.number(),
  cleanFiles: z.number(),
  startedAt: z.string(),
  completedAt: z.string().optional(),
  currentFile: z.string().optional(),
  scanSpeed: z.number().default(0),
  files: z.array(scannedFileSchema),
});

export type Scan = z.infer<typeof scanSchema>;

// Insert scan schema (for creating new scans)
export const insertScanSchema = z.object({
  files: z.array(z.object({
    name: z.string(),
    size: z.number(),
    type: z.string(),
  })),
});

export type InsertScan = z.infer<typeof insertScanSchema>;

// Custom rule schema
export const customRuleSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  type: z.enum(["file_type", "file_size", "file_name", "content_pattern"]),
  enabled: z.boolean(),
  pattern: z.string(),
  severity: z.enum(["low", "medium", "high", "critical"]),
  action: z.enum(["flag", "quarantine", "block"]),
});

export type CustomRule = z.infer<typeof customRuleSchema>;

export const insertCustomRuleSchema = customRuleSchema.omit({ id: true });
export type InsertCustomRule = z.infer<typeof insertCustomRuleSchema>;

// Quarantine item schema
export const quarantineItemSchema = z.object({
  id: z.string(),
  fileId: z.string(),
  fileName: z.string(),
  fileSize: z.number(),
  fileType: z.string(),
  threatName: z.string(),
  threatSeverity: z.enum(["low", "medium", "high", "critical"]),
  threatDescription: z.string(),
  detectedBy: z.string(),
  quarantinedAt: z.string(),
  scanId: z.string(),
});

export type QuarantineItem = z.infer<typeof quarantineItemSchema>;

// Scan history item (lighter version for list)
export const scanHistoryItemSchema = z.object({
  id: z.string(),
  status: z.enum(["pending", "scanning", "completed", "failed"]),
  totalFiles: z.number(),
  threatsFound: z.number(),
  cleanFiles: z.number(),
  startedAt: z.string(),
  completedAt: z.string().optional(),
});

export type ScanHistoryItem = z.infer<typeof scanHistoryItemSchema>;

// Dashboard stats schema
export const dashboardStatsSchema = z.object({
  totalScans: z.number(),
  totalFilesScanned: z.number(),
  threatsDetected: z.number(),
  cleanFiles: z.number(),
  quarantinedFiles: z.number(),
  activeRules: z.number(),
});

export type DashboardStats = z.infer<typeof dashboardStatsSchema>;

// WebSocket message types
export const wsMessageSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("scan_progress"),
    scanId: z.string(),
    fileId: z.string(),
    fileName: z.string(),
    progress: z.number(),
    scannedFiles: z.number(),
    totalFiles: z.number(),
    scanSpeed: z.number(),
  }),
  z.object({
    type: z.literal("file_complete"),
    scanId: z.string(),
    fileId: z.string(),
    status: z.enum(["clean", "threat", "error"]),
    threatName: z.string().optional(),
    threatSeverity: z.enum(["low", "medium", "high", "critical"]).optional(),
    threatDescription: z.string().optional(),
    detectedBy: z.string().optional(),
  }),
  z.object({
    type: z.literal("scan_complete"),
    scanId: z.string(),
    status: z.enum(["completed", "failed"]),
    threatsFound: z.number(),
    cleanFiles: z.number(),
  }),
  z.object({
    type: z.literal("scan_started"),
    scanId: z.string(),
  }),
]);

export type WSMessage = z.infer<typeof wsMessageSchema>;

// Legacy user types (kept for compatibility)
export const users = {
  id: "string",
  username: "string", 
  password: "string",
};

export const insertUserSchema = z.object({
  username: z.string(),
  password: z.string(),
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = { id: string; username: string; password: string };
