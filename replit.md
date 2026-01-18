# KakaoMCP - KakaoTalk Event Detection MCP Server

## Overview
KakaoMCP is a Model Context Protocol (MCP) server that analyzes KakaoTalk messages to automatically detect appointments, reservations, celebrations, and other events. Built with the MCP SDK (version 2025-03-26), it provides tools for AI assistants to query and manage detected events.

## Project Architecture

### Stack
- **Frontend**: React + TypeScript + Vite + Tailwind CSS + shadcn/ui
- **Backend**: Express.js + TypeScript
- **MCP Server**: @modelcontextprotocol/sdk with Streamable HTTP transport
- **AI**: OpenAI via Replit AI Integrations (GPT-4o-mini for message analysis)
- **Storage**: In-memory storage (MemStorage)

### Directory Structure
```
├── client/                     # Frontend React application
│   ├── src/
│   │   ├── components/        # Reusable UI components
│   │   ├── pages/             # Page components
│   │   ├── lib/               # Utilities (queryClient, theme-provider)
│   │   └── hooks/             # Custom React hooks
│   └── public/                # Static assets
├── server/                     # Backend Express server
│   ├── mcp/                   # MCP server implementation
│   │   ├── server.ts          # MCP tools and resources definition
│   │   └── transport.ts       # Streamable HTTP transport handler
│   ├── ai/                    # AI integration
│   │   └── analyzer.ts        # Message analysis with OpenAI
│   ├── routes.ts              # API routes
│   └── storage.ts             # In-memory storage
└── shared/                     # Shared types and schemas
    └── schema.ts              # Zod schemas and TypeScript types
```

## MCP Server Details

### Endpoint
- **URL**: `/mcp` (Streamable HTTP transport)
- **Protocol Version**: 2025-03-26

### Available Tools (6 total - meets Korean MCP registration requirements)
1. **check_appointments** - Check today's or specified date's appointments
2. **get_upcoming_events** - Get list of upcoming events
3. **get_events** - Get all stored events
4. **list_schedules** - List schedules (alias for get_events)
5. **analyze_message** - Analyze KakaoTalk message to detect events
6. **search_events** - Search events by keyword

### Available Resources
1. **events://today** - Today's events (JSON)
2. **events://upcoming** - Upcoming events (JSON)
3. **events://all** - All stored events (JSON)

## API Endpoints

### Events
- `GET /api/events` - Get all events
- `GET /api/events/:id` - Get single event
- `POST /api/events` - Create new event
- `PATCH /api/events/:id` - Update event
- `DELETE /api/events/:id` - Delete event

### Webhooks
- `POST /api/kakao/webhook` - KakaoTalk webhook endpoint
- `GET /api/webhooks/logs` - Get webhook logs
- `GET /api/webhooks/status` - Get webhook status

### Analysis
- `POST /api/analyze` - Analyze message for events

### MCP Info
- `GET /api/mcp/info` - Get MCP server information

## Event Types
- `appointment` - 약속
- `reservation` - 예약
- `celebration` - 경조사
- `deadline` - 마감
- `meeting` - 미팅
- `reminder` - 리마인더
- `other` - 기타

## Design System
- **Theme**: KakaoTalk-inspired yellow theme
- **Primary Color**: HSL 48 100% 50% (Kakao Yellow)
- **Dark Mode**: Supported with automatic toggle
- **Typography**: Inter (sans), JetBrains Mono (mono)

## Recent Changes
- Initial implementation of MCP server with 6 tools and 3 resources
- KakaoTalk webhook integration with automatic event detection
- AI-powered message analysis using GPT-4o-mini
- Admin dashboard with event monitoring and webhook status
- Streamable HTTP transport for MCP specification compliance
- Removed emojis from MCP responses (replaced with bracket notation)
- Added event type validation to prevent invalid types from AI output
- Added get_events and list_schedules tools for full compliance

## Development Notes
- MCP server uses stateless design (no session management)
- Webhook responses are designed to complete within 3 seconds
- AI analysis uses structured JSON output for reliable parsing
- All MCP tool responses are limited to prevent 24k response errors
