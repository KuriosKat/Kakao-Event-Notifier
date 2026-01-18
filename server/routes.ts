import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { handleMCPRequest, handleMCPSSE } from "./mcp/transport";
import { getMCPServerInfo } from "./mcp/server";
import { analyzeMessage } from "./ai/analyzer";
import { insertEventSchema } from "@shared/schema";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  app.post("/mcp", handleMCPRequest);
  app.get("/mcp", handleMCPSSE);
  app.delete("/mcp", (req, res) => {
    res.status(405).json({ error: "Method not allowed" });
  });

  app.get("/api/mcp/info", (req, res) => {
    res.json(getMCPServerInfo());
  });

  app.get("/api/events", async (req, res) => {
    try {
      const events = await storage.getEvents();
      res.json(events);
    } catch (error) {
      console.error("Error fetching events:", error);
      res.status(500).json({ error: "Failed to fetch events" });
    }
  });

  app.get("/api/events/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const event = await storage.getEvent(id);
      if (!event) {
        return res.status(404).json({ error: "Event not found" });
      }
      res.json(event);
    } catch (error) {
      console.error("Error fetching event:", error);
      res.status(500).json({ error: "Failed to fetch event" });
    }
  });

  app.post("/api/events", async (req, res) => {
    try {
      const parsed = insertEventSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid event data", details: parsed.error.errors });
      }
      const event = await storage.createEvent(parsed.data);
      res.status(201).json(event);
    } catch (error) {
      console.error("Error creating event:", error);
      res.status(500).json({ error: "Failed to create event" });
    }
  });

  app.patch("/api/events/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const event = await storage.updateEvent(id, req.body);
      if (!event) {
        return res.status(404).json({ error: "Event not found" });
      }
      res.json(event);
    } catch (error) {
      console.error("Error updating event:", error);
      res.status(500).json({ error: "Failed to update event" });
    }
  });

  app.delete("/api/events/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteEvent(id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting event:", error);
      res.status(500).json({ error: "Failed to delete event" });
    }
  });

  app.get("/api/stats", async (req, res) => {
    try {
      const stats = await storage.getStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching stats:", error);
      res.status(500).json({ error: "Failed to fetch stats" });
    }
  });

  app.get("/api/webhooks/logs", async (req, res) => {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 50;
      const logs = await storage.getWebhookLogs(limit);
      res.json(logs);
    } catch (error) {
      console.error("Error fetching webhook logs:", error);
      res.status(500).json({ error: "Failed to fetch webhook logs" });
    }
  });

  app.get("/api/webhooks/status", async (req, res) => {
    try {
      const status = await storage.getWebhookStatus();
      res.json(status);
    } catch (error) {
      console.error("Error fetching webhook status:", error);
      res.status(500).json({ error: "Failed to fetch webhook status" });
    }
  });

  app.post("/api/kakao/webhook", async (req, res) => {
    const startTime = Date.now();
    
    try {
      const payload = JSON.stringify(req.body);
      const eventType = req.body.event || "message";
      
      await storage.createWebhookLog({
        eventType,
        payload: payload.length > 10000 ? payload.slice(0, 10000) + "..." : payload,
        status: "success",
        responseTime: Date.now() - startTime,
      });

      if (req.body.message || req.body.content) {
        const messageContent = req.body.message || req.body.content;
        const result = await analyzeMessage(messageContent);
        
        if (result.hasEvent && result.event) {
          await storage.createEvent({
            type: result.event.type,
            title: result.event.title,
            description: result.event.description,
            eventDate: result.event.eventDate ? new Date(result.event.eventDate) : null,
            location: result.event.location,
            participants: result.event.participants,
            sourceMessage: messageContent,
            channelId: req.body.channelId || req.body.channel_id,
            userId: req.body.userId || req.body.user_id,
            isConfirmed: false,
          });
        }
      }

      res.status(200).json({ status: "ok" });
    } catch (error) {
      console.error("Webhook processing error:", error);
      
      await storage.createWebhookLog({
        eventType: "error",
        payload: JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
        status: "error",
        responseTime: Date.now() - startTime,
      });

      res.status(200).json({ status: "ok" });
    }
  });

  app.post("/api/analyze", async (req, res) => {
    try {
      const { message } = req.body;
      
      if (!message || typeof message !== "string") {
        return res.status(400).json({ error: "Message is required" });
      }

      const result = await analyzeMessage(message);
      
      if (result.hasEvent && result.event) {
        await storage.createEvent({
          type: result.event.type,
          title: result.event.title,
          description: result.event.description,
          eventDate: result.event.eventDate ? new Date(result.event.eventDate) : null,
          location: result.event.location,
          participants: result.event.participants,
          sourceMessage: message,
          channelId: null,
          userId: null,
          isConfirmed: false,
        });
      }

      res.json(result);
    } catch (error) {
      console.error("Analysis error:", error);
      res.status(500).json({ error: "Failed to analyze message" });
    }
  });

  return httpServer;
}
