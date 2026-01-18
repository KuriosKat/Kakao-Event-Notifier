import { sql } from "drizzle-orm";
import { pgTable, text, varchar, serial, integer, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export const events = pgTable("events", {
  id: serial("id").primaryKey(),
  type: text("type").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  eventDate: timestamp("event_date"),
  location: text("location"),
  participants: text("participants").array(),
  sourceMessage: text("source_message"),
  channelId: text("channel_id"),
  userId: text("user_id"),
  isConfirmed: boolean("is_confirmed").default(false),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export const insertEventSchema = createInsertSchema(events).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertEvent = z.infer<typeof insertEventSchema>;
export type Event = typeof events.$inferSelect;

export const webhookLogs = pgTable("webhook_logs", {
  id: serial("id").primaryKey(),
  eventType: text("event_type").notNull(),
  payload: text("payload"),
  status: text("status").notNull(),
  responseTime: integer("response_time"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export const insertWebhookLogSchema = createInsertSchema(webhookLogs).omit({
  id: true,
  createdAt: true,
});

export type InsertWebhookLog = z.infer<typeof insertWebhookLogSchema>;
export type WebhookLog = typeof webhookLogs.$inferSelect;

export const eventTypeEnum = z.enum([
  "appointment",
  "reservation",
  "celebration",
  "deadline",
  "meeting",
  "reminder",
  "other"
]);

export type EventType = z.infer<typeof eventTypeEnum>;

export const mcpToolRequestSchema = z.object({
  query: z.string().optional(),
  date: z.string().optional(),
  type: eventTypeEnum.optional(),
  limit: z.number().optional().default(10),
});

export type MCPToolRequest = z.infer<typeof mcpToolRequestSchema>;

export * from "./models/chat";
