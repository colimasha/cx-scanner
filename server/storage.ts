import { randomUUID } from "crypto";
import type { 
  Scan, 
  ScannedFile, 
  CustomRule, 
  QuarantineItem, 
  DashboardStats,
  ScanHistoryItem,
  InsertCustomRule
} from "@shared/schema";

export interface IStorage {
  // Scans
  createScan(fileInfos: Array<{ name: string; size: number; type: string }>): Promise<Scan>;
  getScan(id: string): Promise<Scan | undefined>;
  getScans(): Promise<Scan[]>;
  getRecentScans(limit: number): Promise<ScanHistoryItem[]>;
  updateScan(id: string, updates: Partial<Scan>): Promise<Scan | undefined>;
  updateFileInScan(scanId: string, fileId: string, updates: Partial<ScannedFile>): Promise<void>;
  
  // Custom Rules
  createRule(rule: InsertCustomRule): Promise<CustomRule>;
  getRule(id: string): Promise<CustomRule | undefined>;
  getRules(): Promise<CustomRule[]>;
  updateRule(id: string, updates: Partial<CustomRule>): Promise<CustomRule | undefined>;
  deleteRule(id: string): Promise<boolean>;
  
  // Quarantine
  addToQuarantine(item: Omit<QuarantineItem, "id">): Promise<QuarantineItem>;
  getQuarantineItems(): Promise<QuarantineItem[]>;
  getQuarantineItem(id: string): Promise<QuarantineItem | undefined>;
  removeFromQuarantine(id: string): Promise<boolean>;
  
  // Stats
  getStats(): Promise<DashboardStats>;
}

export class MemStorage implements IStorage {
  private scans: Map<string, Scan> = new Map();
  private rules: Map<string, CustomRule> = new Map();
  private quarantine: Map<string, QuarantineItem> = new Map();

  constructor() {
    this.initializeDefaultRules();
  }

  private initializeDefaultRules() {
    const defaultRules: InsertCustomRule[] = [
      {
        name: "Block Executable Files",
        description: "Prevent executable files that may contain malware",
        type: "file_type",
        pattern: ".exe,.dll,.bat,.cmd,.msi,.scr",
        severity: "high",
        action: "quarantine",
        enabled: true,
      },
      {
        name: "Large File Warning",
        description: "Flag files larger than 50MB",
        type: "file_size",
        pattern: ">52428800",
        severity: "low",
        action: "flag",
        enabled: true,
      },
      {
        name: "Script Files Check",
        description: "Check script files for potential threats",
        type: "file_type",
        pattern: ".js,.vbs,.ps1,.sh",
        severity: "medium",
        action: "flag",
        enabled: true,
      },
    ];

    defaultRules.forEach(rule => {
      const id = randomUUID();
      this.rules.set(id, { ...rule, id });
    });
  }

  async createScan(fileInfos: Array<{ name: string; size: number; type: string }>): Promise<Scan> {
    const id = randomUUID();
    const now = new Date().toISOString();
    
    const files: ScannedFile[] = fileInfos.map(f => ({
      id: randomUUID(),
      scanId: id,
      name: f.name,
      size: f.size,
      type: f.type,
      status: "pending" as const,
      progress: 0,
    }));

    const scan: Scan = {
      id,
      status: "pending",
      totalFiles: files.length,
      scannedFiles: 0,
      threatsFound: 0,
      cleanFiles: 0,
      startedAt: now,
      files,
      scanSpeed: 0,
    };

    this.scans.set(id, scan);
    return scan;
  }

  async getScan(id: string): Promise<Scan | undefined> {
    return this.scans.get(id);
  }

  async getScans(): Promise<Scan[]> {
    return Array.from(this.scans.values()).sort(
      (a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime()
    );
  }

  async getRecentScans(limit: number): Promise<ScanHistoryItem[]> {
    const scans = await this.getScans();
    return scans.slice(0, limit).map(scan => ({
      id: scan.id,
      status: scan.status,
      totalFiles: scan.totalFiles,
      threatsFound: scan.threatsFound,
      cleanFiles: scan.cleanFiles,
      startedAt: scan.startedAt,
      completedAt: scan.completedAt,
    }));
  }

  async updateScan(id: string, updates: Partial<Scan>): Promise<Scan | undefined> {
    const scan = this.scans.get(id);
    if (!scan) return undefined;
    
    const updated = { ...scan, ...updates };
    this.scans.set(id, updated);
    return updated;
  }

  async updateFileInScan(scanId: string, fileId: string, updates: Partial<ScannedFile>): Promise<void> {
    const scan = this.scans.get(scanId);
    if (!scan) return;

    const fileIndex = scan.files.findIndex(f => f.id === fileId);
    if (fileIndex === -1) return;

    scan.files[fileIndex] = { ...scan.files[fileIndex], ...updates };
    this.scans.set(scanId, scan);
  }

  async createRule(ruleData: InsertCustomRule): Promise<CustomRule> {
    const id = randomUUID();
    const rule: CustomRule = { ...ruleData, id };
    this.rules.set(id, rule);
    return rule;
  }

  async getRule(id: string): Promise<CustomRule | undefined> {
    return this.rules.get(id);
  }

  async getRules(): Promise<CustomRule[]> {
    return Array.from(this.rules.values());
  }

  async updateRule(id: string, updates: Partial<CustomRule>): Promise<CustomRule | undefined> {
    const rule = this.rules.get(id);
    if (!rule) return undefined;
    
    const updated = { ...rule, ...updates };
    this.rules.set(id, updated);
    return updated;
  }

  async deleteRule(id: string): Promise<boolean> {
    return this.rules.delete(id);
  }

  async addToQuarantine(item: Omit<QuarantineItem, "id">): Promise<QuarantineItem> {
    const id = randomUUID();
    const quarantineItem: QuarantineItem = { ...item, id };
    this.quarantine.set(id, quarantineItem);
    return quarantineItem;
  }

  async getQuarantineItems(): Promise<QuarantineItem[]> {
    return Array.from(this.quarantine.values()).sort(
      (a, b) => new Date(b.quarantinedAt).getTime() - new Date(a.quarantinedAt).getTime()
    );
  }

  async getQuarantineItem(id: string): Promise<QuarantineItem | undefined> {
    return this.quarantine.get(id);
  }

  async removeFromQuarantine(id: string): Promise<boolean> {
    return this.quarantine.delete(id);
  }

  async getStats(): Promise<DashboardStats> {
    const scans = Array.from(this.scans.values());
    const rules = Array.from(this.rules.values());
    const quarantine = Array.from(this.quarantine.values());

    return {
      totalScans: scans.length,
      totalFilesScanned: scans.reduce((acc, s) => acc + s.scannedFiles, 0),
      threatsDetected: scans.reduce((acc, s) => acc + s.threatsFound, 0),
      cleanFiles: scans.reduce((acc, s) => acc + s.cleanFiles, 0),
      quarantinedFiles: quarantine.length,
      activeRules: rules.filter(r => r.enabled).length,
    };
  }
}

export const storage = new MemStorage();
