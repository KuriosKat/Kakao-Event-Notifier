import { type User, type InsertUser, type Event, type InsertEvent, type WebhookLog, type InsertWebhookLog } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  getEvents(): Promise<Event[]>;
  getEvent(id: number): Promise<Event | undefined>;
  getEventsByDate(date: Date): Promise<Event[]>;
  getEventsByType(type: string): Promise<Event[]>;
  getUpcomingEvents(limit?: number): Promise<Event[]>;
  createEvent(event: InsertEvent): Promise<Event>;
  updateEvent(id: number, event: Partial<InsertEvent>): Promise<Event | undefined>;
  deleteEvent(id: number): Promise<void>;
  
  getWebhookLogs(limit?: number): Promise<WebhookLog[]>;
  createWebhookLog(log: InsertWebhookLog): Promise<WebhookLog>;
  
  getStats(): Promise<{
    totalEvents: number;
    todayEvents: number;
    weekEvents: number;
    successRate: number;
  }>;
  
  getWebhookStatus(): Promise<{
    isActive: boolean;
    lastReceived: string | null;
    totalReceived: number;
    successRate: number;
  }>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private events: Map<number, Event>;
  private webhookLogs: Map<number, WebhookLog>;
  private eventIdCounter: number;
  private webhookLogIdCounter: number;

  constructor() {
    this.users = new Map();
    this.events = new Map();
    this.webhookLogs = new Map();
    this.eventIdCounter = 1;
    this.webhookLogIdCounter = 1;
    
    this.seedSampleData();
  }

  private seedSampleData() {
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const nextWeek = new Date(now);
    nextWeek.setDate(nextWeek.getDate() + 7);

    const sampleEvents: InsertEvent[] = [
      {
        type: "appointment",
        title: "점심 약속",
        description: "친구들과 강남역 맛집에서 점심 식사",
        eventDate: tomorrow,
        location: "강남역 2번 출구",
        participants: ["민수", "영희"],
        sourceMessage: "내일 점심 12시에 강남역에서 보자!",
        channelId: "sample",
        userId: "user1",
        isConfirmed: true,
      },
      {
        type: "reservation",
        title: "치과 예약",
        description: "정기 검진",
        eventDate: nextWeek,
        location: "서울치과의원",
        participants: [],
        sourceMessage: "다음주 수요일 오후 3시 치과 예약됨",
        channelId: "sample",
        userId: "user1",
        isConfirmed: true,
      },
      {
        type: "celebration",
        title: "친구 결혼식",
        description: "대학 동기 결혼식",
        eventDate: new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000),
        location: "그랜드 하얏트 호텔",
        participants: ["대학 동기들"],
        sourceMessage: "2주 뒤 토요일 친구 결혼식이야",
        channelId: "sample",
        userId: "user1",
        isConfirmed: false,
      },
    ];

    sampleEvents.forEach((event) => {
      this.createEvent(event);
    });
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async getEvents(): Promise<Event[]> {
    return Array.from(this.events.values()).sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async getEvent(id: number): Promise<Event | undefined> {
    return this.events.get(id);
  }

  async getEventsByDate(date: Date): Promise<Event[]> {
    const targetDate = new Date(date);
    targetDate.setHours(0, 0, 0, 0);
    const nextDay = new Date(targetDate);
    nextDay.setDate(nextDay.getDate() + 1);

    return Array.from(this.events.values()).filter((event) => {
      if (!event.eventDate) return false;
      const eventDate = new Date(event.eventDate);
      return eventDate >= targetDate && eventDate < nextDay;
    });
  }

  async getEventsByType(type: string): Promise<Event[]> {
    return Array.from(this.events.values()).filter((event) => event.type === type);
  }

  async getUpcomingEvents(limit: number = 10): Promise<Event[]> {
    const now = new Date();
    return Array.from(this.events.values())
      .filter((event) => event.eventDate && new Date(event.eventDate) >= now)
      .sort((a, b) => new Date(a.eventDate!).getTime() - new Date(b.eventDate!).getTime())
      .slice(0, limit);
  }

  async createEvent(insertEvent: InsertEvent): Promise<Event> {
    const id = this.eventIdCounter++;
    const now = new Date();
    const event: Event = {
      ...insertEvent,
      id,
      createdAt: now,
      updatedAt: now,
      description: insertEvent.description ?? null,
      eventDate: insertEvent.eventDate ?? null,
      location: insertEvent.location ?? null,
      participants: insertEvent.participants ?? null,
      sourceMessage: insertEvent.sourceMessage ?? null,
      channelId: insertEvent.channelId ?? null,
      userId: insertEvent.userId ?? null,
      isConfirmed: insertEvent.isConfirmed ?? false,
    };
    this.events.set(id, event);
    return event;
  }

  async updateEvent(id: number, updates: Partial<InsertEvent>): Promise<Event | undefined> {
    const event = this.events.get(id);
    if (!event) return undefined;

    const updatedEvent: Event = {
      ...event,
      ...updates,
      updatedAt: new Date(),
    };
    this.events.set(id, updatedEvent);
    return updatedEvent;
  }

  async deleteEvent(id: number): Promise<void> {
    this.events.delete(id);
  }

  async getWebhookLogs(limit: number = 50): Promise<WebhookLog[]> {
    return Array.from(this.webhookLogs.values())
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, limit);
  }

  async createWebhookLog(insertLog: InsertWebhookLog): Promise<WebhookLog> {
    const id = this.webhookLogIdCounter++;
    const log: WebhookLog = {
      ...insertLog,
      id,
      createdAt: new Date(),
      payload: insertLog.payload ?? null,
      responseTime: insertLog.responseTime ?? null,
    };
    this.webhookLogs.set(id, log);
    return log;
  }

  async getStats(): Promise<{
    totalEvents: number;
    todayEvents: number;
    weekEvents: number;
    successRate: number;
  }> {
    const events = Array.from(this.events.values());
    const now = new Date();
    const today = new Date(now);
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const nextWeek = new Date(today);
    nextWeek.setDate(nextWeek.getDate() + 7);

    const todayEvents = events.filter((e) => {
      if (!e.eventDate) return false;
      const d = new Date(e.eventDate);
      return d >= today && d < tomorrow;
    }).length;

    const weekEvents = events.filter((e) => {
      if (!e.eventDate) return false;
      const d = new Date(e.eventDate);
      return d >= today && d < nextWeek;
    }).length;

    const logs = Array.from(this.webhookLogs.values());
    const successLogs = logs.filter((l) => l.status === 'success').length;
    const successRate = logs.length > 0 ? Math.round((successLogs / logs.length) * 100) : 100;

    return {
      totalEvents: events.length,
      todayEvents,
      weekEvents,
      successRate,
    };
  }

  async getWebhookStatus(): Promise<{
    isActive: boolean;
    lastReceived: string | null;
    totalReceived: number;
    successRate: number;
  }> {
    const logs = Array.from(this.webhookLogs.values());
    const successLogs = logs.filter((l) => l.status === 'success').length;
    const lastLog = logs.sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )[0];

    return {
      isActive: logs.length > 0,
      lastReceived: lastLog ? lastLog.createdAt.toISOString() : null,
      totalReceived: logs.length,
      successRate: logs.length > 0 ? Math.round((successLogs / logs.length) * 100) : 100,
    };
  }
}

export const storage = new MemStorage();
