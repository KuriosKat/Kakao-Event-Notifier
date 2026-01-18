import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { storage } from "../storage";
import { analyzeMessage } from "../ai/analyzer";

export const MCP_SERVER_INFO = {
  name: "kakaomcp",
  version: "1.0.0",
  protocolVersion: "2025-03-26",
};

export function createMCPServer() {
  const server = new McpServer({
    name: MCP_SERVER_INFO.name,
    version: MCP_SERVER_INFO.version,
  });

  server.tool(
    "check_appointments",
    "오늘 또는 지정된 날짜의 약속/일정을 확인합니다. 예: '오늘 뭐 약속 없었나?' 질문에 응답할 때 사용합니다.",
    {
      date: z.string().optional().describe("조회할 날짜 (YYYY-MM-DD 형식, 생략시 오늘)"),
      type: z.enum(["appointment", "reservation", "celebration", "deadline", "meeting", "reminder", "other"]).optional().describe("이벤트 유형 필터"),
    },
    async ({ date, type }) => {
      const targetDate = date ? new Date(date) : new Date();
      let events = await storage.getEventsByDate(targetDate);
      
      if (type) {
        events = events.filter(e => e.type === type);
      }

      if (events.length === 0) {
        const dateStr = targetDate.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' });
        return {
          content: [{
            type: "text" as const,
            text: `${dateStr}에는 등록된 일정이 없습니다.`
          }]
        };
      }

      const eventList = events.map(e => {
        const time = e.eventDate 
          ? new Date(e.eventDate).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })
          : '시간 미정';
        return `- [${e.type}] ${e.title} (${time})${e.location ? ` @ ${e.location}` : ''}`;
      }).join('\n');

      const dateStr = targetDate.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' });
      
      return {
        content: [{
          type: "text" as const,
          text: `[${dateStr}] 일정 (${events.length}건):\n\n${eventList}`
        }]
      };
    }
  );

  server.tool(
    "get_upcoming_events",
    "다가오는 일정 목록을 조회합니다. 이번 주, 이번 달 등의 일정을 확인할 때 사용합니다.",
    {
      limit: z.number().optional().default(10).describe("조회할 최대 일정 수 (기본값: 10)"),
      type: z.enum(["appointment", "reservation", "celebration", "deadline", "meeting", "reminder", "other"]).optional().describe("이벤트 유형 필터"),
    },
    async ({ limit, type }) => {
      let events = await storage.getUpcomingEvents(limit);
      
      if (type) {
        events = events.filter(e => e.type === type);
      }

      if (events.length === 0) {
        return {
          content: [{
            type: "text" as const,
            text: "예정된 일정이 없습니다."
          }]
        };
      }

      const eventList = events.map(e => {
        const dateTime = e.eventDate 
          ? new Date(e.eventDate).toLocaleString('ko-KR', { 
              month: 'short', 
              day: 'numeric', 
              weekday: 'short',
              hour: '2-digit', 
              minute: '2-digit' 
            })
          : '날짜 미정';
        return `- [${e.type}] ${e.title} (${dateTime})${e.location ? ` @ ${e.location}` : ''}`;
      }).join('\n');

      return {
        content: [{
          type: "text" as const,
          text: `[다가오는 일정] (${events.length}건):\n\n${eventList}`
        }]
      };
    }
  );

  server.tool(
    "analyze_message",
    "KakaoTalk 메시지를 분석하여 약속, 예약, 경조사 등의 일정을 감지합니다.",
    {
      message: z.string().describe("분석할 KakaoTalk 메시지 내용"),
      save: z.boolean().optional().default(true).describe("감지된 일정을 저장할지 여부 (기본값: true)"),
    },
    async ({ message, save }) => {
      try {
        const result = await analyzeMessage(message);
        
        if (!result.hasEvent || !result.event) {
          return {
            content: [{
              type: "text" as const,
              text: `메시지 분석 완료: 일정이 감지되지 않았습니다.\n\n분석 메시지: "${message}"`
            }]
          };
        }

        if (save) {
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

        const eventInfo = [
          `[제목] ${result.event.title}`,
          `[유형] ${result.event.type}`,
          result.event.eventDate ? `[일시] ${result.event.eventDate}` : null,
          result.event.location ? `[장소] ${result.event.location}` : null,
          result.event.participants?.length ? `[참석자] ${result.event.participants.join(', ')}` : null,
          `[신뢰도] ${Math.round(result.confidence * 100)}%`,
        ].filter(Boolean).join('\n');

        return {
          content: [{
            type: "text" as const,
            text: `[일정 감지됨]${save ? ' (저장됨)' : ''}\n\n${eventInfo}\n\n원본 메시지: "${message}"`
          }]
        };
      } catch (error) {
        return {
          content: [{
            type: "text" as const,
            text: `분석 중 오류가 발생했습니다: ${error instanceof Error ? error.message : '알 수 없는 오류'}`
          }],
          isError: true,
        };
      }
    }
  );

  server.tool(
    "search_events",
    "키워드로 일정을 검색합니다.",
    {
      query: z.string().describe("검색할 키워드"),
      limit: z.number().optional().default(10).describe("최대 결과 수"),
    },
    async ({ query, limit }) => {
      const allEvents = await storage.getEvents();
      const searchLower = query.toLowerCase();
      
      const matchedEvents = allEvents.filter(e => 
        e.title.toLowerCase().includes(searchLower) ||
        e.description?.toLowerCase().includes(searchLower) ||
        e.location?.toLowerCase().includes(searchLower) ||
        e.participants?.some(p => p.toLowerCase().includes(searchLower))
      ).slice(0, limit);

      if (matchedEvents.length === 0) {
        return {
          content: [{
            type: "text" as const,
            text: `"${query}" 키워드로 검색된 일정이 없습니다.`
          }]
        };
      }

      const eventList = matchedEvents.map(e => {
        const dateTime = e.eventDate 
          ? new Date(e.eventDate).toLocaleString('ko-KR', { 
              month: 'short', 
              day: 'numeric',
              hour: '2-digit', 
              minute: '2-digit' 
            })
          : '날짜 미정';
        return `- [${e.type}] ${e.title} (${dateTime})`;
      }).join('\n');

      return {
        content: [{
          type: "text" as const,
          text: `[검색 결과] "${query}" (${matchedEvents.length}건):\n\n${eventList}`
        }]
      };
    }
  );

  server.tool(
    "get_events",
    "전체 이벤트 목록을 조회합니다. 저장된 모든 일정을 확인할 때 사용합니다.",
    {
      limit: z.number().optional().default(20).describe("조회할 최대 일정 수 (기본값: 20)"),
      type: z.enum(["appointment", "reservation", "celebration", "deadline", "meeting", "reminder", "other"]).optional().describe("이벤트 유형 필터"),
    },
    async ({ limit, type }) => {
      let events = await storage.getEvents();
      
      if (type) {
        events = events.filter(e => e.type === type);
      }
      
      events = events.slice(0, limit);

      if (events.length === 0) {
        return {
          content: [{
            type: "text" as const,
            text: "저장된 일정이 없습니다."
          }]
        };
      }

      const eventList = events.map(e => {
        const dateTime = e.eventDate 
          ? new Date(e.eventDate).toLocaleString('ko-KR', { 
              month: 'short', 
              day: 'numeric',
              hour: '2-digit', 
              minute: '2-digit' 
            })
          : '날짜 미정';
        return `- [${e.type}] ${e.title} (${dateTime})${e.location ? ` @ ${e.location}` : ''}`;
      }).join('\n');

      return {
        content: [{
          type: "text" as const,
          text: `[전체 일정] (${events.length}건):\n\n${eventList}`
        }]
      };
    }
  );

  server.tool(
    "list_schedules",
    "일정 목록을 조회합니다. get_events의 별칭으로, 동일한 기능을 수행합니다.",
    {
      limit: z.number().optional().default(20).describe("조회할 최대 일정 수 (기본값: 20)"),
      type: z.enum(["appointment", "reservation", "celebration", "deadline", "meeting", "reminder", "other"]).optional().describe("이벤트 유형 필터"),
    },
    async ({ limit, type }) => {
      let events = await storage.getEvents();
      
      if (type) {
        events = events.filter(e => e.type === type);
      }
      
      events = events.slice(0, limit);

      if (events.length === 0) {
        return {
          content: [{
            type: "text" as const,
            text: "저장된 일정이 없습니다."
          }]
        };
      }

      const eventList = events.map(e => {
        const dateTime = e.eventDate 
          ? new Date(e.eventDate).toLocaleString('ko-KR', { 
              month: 'short', 
              day: 'numeric',
              hour: '2-digit', 
              minute: '2-digit' 
            })
          : '날짜 미정';
        return `- [${e.type}] ${e.title} (${dateTime})${e.location ? ` @ ${e.location}` : ''}`;
      }).join('\n');

      return {
        content: [{
          type: "text" as const,
          text: `[일정 목록] (${events.length}건):\n\n${eventList}`
        }]
      };
    }
  );

  server.resource(
    "events://today",
    "오늘의 일정 목록",
    async (uri) => {
      const events = await storage.getEventsByDate(new Date());
      return {
        contents: [{
          uri: uri.href,
          mimeType: "application/json",
          text: JSON.stringify(events, null, 2),
        }]
      };
    }
  );

  server.resource(
    "events://upcoming",
    "다가오는 일정 목록 (최대 20건)",
    async (uri) => {
      const events = await storage.getUpcomingEvents(20);
      return {
        contents: [{
          uri: uri.href,
          mimeType: "application/json",
          text: JSON.stringify(events, null, 2),
        }]
      };
    }
  );

  server.resource(
    "events://all",
    "모든 일정 목록",
    async (uri) => {
      const events = await storage.getEvents();
      return {
        contents: [{
          uri: uri.href,
          mimeType: "application/json",
          text: JSON.stringify(events, null, 2),
        }]
      };
    }
  );

  return server;
}

export function getMCPServerInfo() {
  return {
    name: MCP_SERVER_INFO.name,
    version: MCP_SERVER_INFO.version,
    protocolVersion: MCP_SERVER_INFO.protocolVersion,
    capabilities: {
      tools: true,
      resources: true,
      prompts: false,
    },
    tools: [
      {
        name: "check_appointments",
        description: "오늘 또는 지정된 날짜의 약속/일정을 확인합니다",
      },
      {
        name: "get_upcoming_events",
        description: "다가오는 일정 목록을 조회합니다",
      },
      {
        name: "get_events",
        description: "전체 이벤트 목록을 조회합니다",
      },
      {
        name: "list_schedules",
        description: "일정 목록을 조회합니다 (get_events 별칭)",
      },
      {
        name: "analyze_message",
        description: "KakaoTalk 메시지를 분석하여 일정을 감지합니다",
      },
      {
        name: "search_events",
        description: "키워드로 일정을 검색합니다",
      },
    ],
    resources: [
      {
        uri: "events://today",
        name: "오늘의 일정",
        description: "오늘 예정된 모든 일정 목록",
      },
      {
        uri: "events://upcoming",
        name: "다가오는 일정",
        description: "향후 예정된 일정 목록 (최대 20건)",
      },
      {
        uri: "events://all",
        name: "전체 일정",
        description: "저장된 모든 일정 목록",
      },
    ],
  };
}
