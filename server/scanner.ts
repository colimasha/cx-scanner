import { storage } from "./storage";
import type { CustomRule, ScannedFile } from "@shared/schema";

interface ScanResult {
  status: "clean" | "threat" | "error";
  threatName?: string;
  threatSeverity?: "low" | "medium" | "high" | "critical";
  threatDescription?: string;
  detectedBy?: string;
}

const KNOWN_THREATS: Record<string, { name: string; severity: "low" | "medium" | "high" | "critical"; description: string }> = {
  "eicar": {
    name: "EICAR-Test-File",
    severity: "low",
    description: "This is the EICAR antivirus test file, used for testing antivirus detection",
  },
  "trojan": {
    name: "Trojan.Generic",
    severity: "high",
    description: "Generic trojan horse malware that may steal sensitive information",
  },
  "ransomware": {
    name: "Ransom.WannaCry",
    severity: "critical",
    description: "Ransomware that encrypts files and demands payment for decryption",
  },
  "adware": {
    name: "Adware.PopupGen",
    severity: "low",
    description: "Potentially unwanted program that displays advertisements",
  },
  "spyware": {
    name: "Spyware.KeyLogger",
    severity: "high",
    description: "Malware that records keystrokes to steal passwords and sensitive data",
  },
  "virus": {
    name: "Win32.Virus.Generic",
    severity: "medium",
    description: "Generic virus that can replicate and spread to other files",
  },
};

export class ScanningEngine {
  private activeScans: Map<string, boolean> = new Map();

  async simulateClamAVScan(fileName: string, fileSize: number, fileType: string): Promise<ScanResult> {
    await this.delay(100 + Math.random() * 200);

    const lowerName = fileName.toLowerCase();
    
    for (const [keyword, threat] of Object.entries(KNOWN_THREATS)) {
      if (lowerName.includes(keyword)) {
        return {
          status: "threat",
          threatName: threat.name,
          threatSeverity: threat.severity,
          threatDescription: threat.description,
          detectedBy: "ClamAV",
        };
      }
    }

    if (Math.random() < 0.05) {
      const threats = Object.values(KNOWN_THREATS);
      const randomThreat = threats[Math.floor(Math.random() * threats.length)];
      return {
        status: "threat",
        threatName: randomThreat.name,
        threatSeverity: randomThreat.severity,
        threatDescription: randomThreat.description,
        detectedBy: "ClamAV",
      };
    }

    return { status: "clean" };
  }

  async checkCustomRules(
    fileName: string, 
    fileSize: number, 
    fileType: string
  ): Promise<ScanResult | null> {
    const rules = await storage.getRules();
    const enabledRules = rules.filter(r => r.enabled);

    for (const rule of enabledRules) {
      const matched = this.matchRule(rule, fileName, fileSize, fileType);
      if (matched) {
        return {
          status: rule.action === "flag" ? "clean" : "threat",
          threatName: `Rule: ${rule.name}`,
          threatSeverity: rule.severity,
          threatDescription: rule.description,
          detectedBy: "Custom Rule Engine",
        };
      }
    }

    return null;
  }

  private matchRule(rule: CustomRule, fileName: string, fileSize: number, fileType: string): boolean {
    const lowerName = fileName.toLowerCase();
    const pattern = rule.pattern.toLowerCase();

    switch (rule.type) {
      case "file_type": {
        const extensions = pattern.split(",").map(e => e.trim());
        return extensions.some(ext => lowerName.endsWith(ext));
      }
      case "file_size": {
        if (pattern.startsWith(">")) {
          const threshold = parseInt(pattern.slice(1), 10);
          return fileSize > threshold;
        }
        if (pattern.startsWith("<")) {
          const threshold = parseInt(pattern.slice(1), 10);
          return fileSize < threshold;
        }
        return false;
      }
      case "file_name": {
        try {
          const regex = new RegExp(pattern, "i");
          return regex.test(lowerName);
        } catch {
          return lowerName.includes(pattern);
        }
      }
      case "content_pattern": {
        return false;
      }
      default:
        return false;
    }
  }

  async scanFile(
    scanId: string,
    file: ScannedFile,
    onProgress: (progress: number) => void
  ): Promise<ScanResult> {
    const ruleResult = await this.checkCustomRules(file.name, file.size, file.type);
    
    if (ruleResult && ruleResult.status === "threat") {
      onProgress(100);
      return ruleResult;
    }

    const steps = 5;
    for (let i = 1; i <= steps; i++) {
      if (!this.activeScans.get(scanId)) {
        return { status: "error" };
      }
      
      await this.delay(50 + Math.random() * 100);
      onProgress(Math.round((i / steps) * 80));
    }

    const clamResult = await this.simulateClamAVScan(file.name, file.size, file.type);
    onProgress(100);

    if (clamResult.status === "threat") {
      return clamResult;
    }

    if (ruleResult) {
      return ruleResult;
    }

    return clamResult;
  }

  async startScan(
    scanId: string,
    onProgress: (data: {
      fileId: string;
      fileName: string;
      progress: number;
      scannedFiles: number;
      totalFiles: number;
      scanSpeed: number;
    }) => void,
    onFileComplete: (data: {
      fileId: string;
      result: ScanResult;
    }) => void,
    onScanComplete: (data: {
      threatsFound: number;
      cleanFiles: number;
      status: "completed" | "failed";
    }) => void
  ): Promise<void> {
    const scan = await storage.getScan(scanId);
    if (!scan) return;

    this.activeScans.set(scanId, true);

    await storage.updateScan(scanId, { status: "scanning" });

    let scannedFiles = 0;
    let threatsFound = 0;
    let cleanFiles = 0;
    const startTime = Date.now();

    for (const file of scan.files) {
      if (!this.activeScans.get(scanId)) {
        break;
      }

      await storage.updateFileInScan(scanId, file.id, { status: "scanning" });
      await storage.updateScan(scanId, { currentFile: file.name });

      const result = await this.scanFile(scanId, file, (progress) => {
        const elapsed = (Date.now() - startTime) / 1000;
        const bytesScanned = scan.files
          .slice(0, scannedFiles)
          .reduce((acc, f) => acc + f.size, 0) + (file.size * progress / 100);
        const scanSpeed = elapsed > 0 ? Math.round(bytesScanned / elapsed) : 0;

        onProgress({
          fileId: file.id,
          fileName: file.name,
          progress,
          scannedFiles,
          totalFiles: scan.totalFiles,
          scanSpeed,
        });
      });

      scannedFiles++;
      
      if (result.status === "threat") {
        threatsFound++;
        await storage.addToQuarantine({
          fileId: file.id,
          fileName: file.name,
          fileSize: file.size,
          fileType: file.type,
          threatName: result.threatName || "Unknown Threat",
          threatSeverity: result.threatSeverity || "medium",
          threatDescription: result.threatDescription || "Detected as potential threat",
          detectedBy: result.detectedBy || "Unknown",
          quarantinedAt: new Date().toISOString(),
          scanId: scanId,
        });
      } else if (result.status === "clean") {
        cleanFiles++;
      }

      await storage.updateFileInScan(scanId, file.id, {
        status: result.status,
        threatName: result.threatName,
        threatSeverity: result.threatSeverity,
        threatDescription: result.threatDescription,
        detectedBy: result.detectedBy,
        scannedAt: new Date().toISOString(),
        progress: 100,
      });

      await storage.updateScan(scanId, {
        scannedFiles,
        threatsFound,
        cleanFiles,
      });

      onFileComplete({
        fileId: file.id,
        result,
      });

      await this.delay(50);
    }

    const finalStatus = this.activeScans.get(scanId) ? "completed" : "failed";
    
    await storage.updateScan(scanId, {
      status: finalStatus,
      completedAt: new Date().toISOString(),
      currentFile: undefined,
    });

    this.activeScans.delete(scanId);

    onScanComplete({
      threatsFound,
      cleanFiles,
      status: finalStatus,
    });
  }

  cancelScan(scanId: string): void {
    this.activeScans.set(scanId, false);
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

export const scanningEngine = new ScanningEngine();
