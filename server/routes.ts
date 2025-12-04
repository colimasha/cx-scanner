import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import multer from "multer";
import path from "path";
import fs from "fs";
import { storage } from "./storage";
import { scanningEngine } from "./scanner";
import { insertCustomRuleSchema } from "@shared/schema";

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      const uploadDir = path.join(process.cwd(), "uploads");
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }
      cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
      cb(null, uniqueSuffix + "-" + file.originalname);
    },
  }),
  limits: {
    fileSize: 100 * 1024 * 1024,
  },
});

const wsClients = new Set<WebSocket>();

function broadcast(message: object) {
  const data = JSON.stringify(message);
  wsClients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(data);
    }
  });
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  const wss = new WebSocketServer({ server: httpServer, path: "/ws" });

  wss.on("connection", (ws) => {
    wsClients.add(ws);
    console.log("WebSocket client connected");

    ws.on("close", () => {
      wsClients.delete(ws);
      console.log("WebSocket client disconnected");
    });

    ws.on("error", (error) => {
      console.error("WebSocket error:", error);
      wsClients.delete(ws);
    });
  });

  app.get("/api/stats", async (req, res) => {
    try {
      const stats = await storage.getStats();
      res.json(stats);
    } catch (error) {
      console.error("Error getting stats:", error);
      res.status(500).json({ error: "Failed to get stats" });
    }
  });

  app.get("/api/scans", async (req, res) => {
    try {
      const scans = await storage.getScans();
      res.json(scans);
    } catch (error) {
      console.error("Error getting scans:", error);
      res.status(500).json({ error: "Failed to get scans" });
    }
  });

  app.get("/api/scans/recent", async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 5;
      const scans = await storage.getRecentScans(limit);
      res.json(scans);
    } catch (error) {
      console.error("Error getting recent scans:", error);
      res.status(500).json({ error: "Failed to get recent scans" });
    }
  });

  app.get("/api/scans/:id", async (req, res) => {
    try {
      const scan = await storage.getScan(req.params.id);
      if (!scan) {
        return res.status(404).json({ error: "Scan not found" });
      }
      res.json(scan);
    } catch (error) {
      console.error("Error getting scan:", error);
      res.status(500).json({ error: "Failed to get scan" });
    }
  });

  app.post("/api/scans", upload.array("files", 50), async (req, res) => {
    try {
      const files = req.files as Express.Multer.File[];
      if (!files || files.length === 0) {
        return res.status(400).json({ error: "No files uploaded" });
      }

      const fileInfos = files.map((f) => ({
        name: f.originalname,
        size: f.size,
        type: f.mimetype,
      }));

      const scan = await storage.createScan(fileInfos);

      broadcast({
        type: "scan_started",
        scanId: scan.id,
      });

      res.json(scan);

      setImmediate(() => {
        scanningEngine.startScan(
          scan.id,
          (progressData) => {
            broadcast({
              type: "scan_progress",
              scanId: scan.id,
              ...progressData,
            });
          },
          (fileData) => {
            broadcast({
              type: "file_complete",
              scanId: scan.id,
              fileId: fileData.fileId,
              status: fileData.result.status,
              threatName: fileData.result.threatName,
              threatSeverity: fileData.result.threatSeverity,
              threatDescription: fileData.result.threatDescription,
              detectedBy: fileData.result.detectedBy,
            });
          },
          (scanData) => {
            broadcast({
              type: "scan_complete",
              scanId: scan.id,
              ...scanData,
            });
          }
        );
      });

      files.forEach((f) => {
        fs.unlink(f.path, (err) => {
          if (err) console.error("Error deleting file:", err);
        });
      });
    } catch (error) {
      console.error("Error creating scan:", error);
      res.status(500).json({ error: "Failed to create scan" });
    }
  });

  app.post("/api/scans/:id/cancel", async (req, res) => {
    try {
      const scan = await storage.getScan(req.params.id);
      if (!scan) {
        return res.status(404).json({ error: "Scan not found" });
      }

      scanningEngine.cancelScan(req.params.id);
      await storage.updateScan(req.params.id, { status: "failed" });
      
      res.json({ success: true });
    } catch (error) {
      console.error("Error canceling scan:", error);
      res.status(500).json({ error: "Failed to cancel scan" });
    }
  });

  app.get("/api/rules", async (req, res) => {
    try {
      const rules = await storage.getRules();
      res.json(rules);
    } catch (error) {
      console.error("Error getting rules:", error);
      res.status(500).json({ error: "Failed to get rules" });
    }
  });

  app.post("/api/rules", async (req, res) => {
    try {
      const parseResult = insertCustomRuleSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ error: "Invalid rule data", details: parseResult.error });
      }

      const rule = await storage.createRule(parseResult.data);
      res.status(201).json(rule);
    } catch (error) {
      console.error("Error creating rule:", error);
      res.status(500).json({ error: "Failed to create rule" });
    }
  });

  app.patch("/api/rules/:id", async (req, res) => {
    try {
      const rule = await storage.updateRule(req.params.id, req.body);
      if (!rule) {
        return res.status(404).json({ error: "Rule not found" });
      }
      res.json(rule);
    } catch (error) {
      console.error("Error updating rule:", error);
      res.status(500).json({ error: "Failed to update rule" });
    }
  });

  app.delete("/api/rules/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteRule(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Rule not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting rule:", error);
      res.status(500).json({ error: "Failed to delete rule" });
    }
  });

  app.get("/api/quarantine", async (req, res) => {
    try {
      const items = await storage.getQuarantineItems();
      res.json(items);
    } catch (error) {
      console.error("Error getting quarantine items:", error);
      res.status(500).json({ error: "Failed to get quarantine items" });
    }
  });

  app.delete("/api/quarantine/:id", async (req, res) => {
    try {
      const deleted = await storage.removeFromQuarantine(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Quarantine item not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting quarantine item:", error);
      res.status(500).json({ error: "Failed to delete quarantine item" });
    }
  });

  app.post("/api/quarantine/:id/restore", async (req, res) => {
    try {
      const item = await storage.getQuarantineItem(req.params.id);
      if (!item) {
        return res.status(404).json({ error: "Quarantine item not found" });
      }

      await storage.removeFromQuarantine(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error restoring quarantine item:", error);
      res.status(500).json({ error: "Failed to restore quarantine item" });
    }
  });

  return httpServer;
}
