import type { Request, Response } from "express";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createMCPServer } from "./server";

let mcpServer: ReturnType<typeof createMCPServer> | null = null;

export function getMCPServer() {
  if (!mcpServer) {
    mcpServer = createMCPServer();
  }
  return mcpServer;
}

export async function handleMCPRequest(req: Request, res: Response) {
  const server = getMCPServer();
  
  try {
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
    });

    res.on("close", () => {
      transport.close();
    });

    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (error) {
    console.error("MCP request error:", error);
    if (!res.headersSent) {
      res.status(500).json({
        jsonrpc: "2.0",
        error: {
          code: -32603,
          message: "Internal server error",
        },
        id: null,
      });
    }
  }
}

export async function handleMCPSSE(req: Request, res: Response) {
  const server = getMCPServer();

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");

  try {
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
    });

    res.on("close", () => {
      transport.close();
    });

    await server.connect(transport);
    await transport.handleRequest(req, res);
  } catch (error) {
    console.error("MCP SSE error:", error);
    res.write(`event: error\ndata: ${JSON.stringify({ error: "Connection failed" })}\n\n`);
    res.end();
  }
}
