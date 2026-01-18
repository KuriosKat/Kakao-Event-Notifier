import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Server, CheckCircle, Copy, ExternalLink, Wrench, FileText, Zap } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface MCPServerInfo {
  name: string;
  version: string;
  protocolVersion: string;
  capabilities: {
    tools: boolean;
    resources: boolean;
    prompts: boolean;
  };
  tools: Array<{
    name: string;
    description: string;
  }>;
  resources: Array<{
    uri: string;
    name: string;
    description: string;
  }>;
}

export default function MCPServerPage() {
  const { toast } = useToast();
  
  const { data: serverInfo, isLoading } = useQuery<MCPServerInfo>({
    queryKey: ['/api/mcp/info'],
  });

  const mcpUrl = typeof window !== 'undefined' 
    ? `${window.location.origin}/mcp`
    : '';

  const copyMcpUrl = () => {
    navigator.clipboard.writeText(mcpUrl);
    toast({
      title: "복사됨",
      description: "MCP 서버 URL이 클립보드에 복사되었습니다.",
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight" data-testid="text-mcp-title">MCP 서버</h1>
        <p className="text-muted-foreground">Model Context Protocol 서버 상태 및 도구 정보를 확인하세요.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Server className="w-5 h-5 text-primary" />
              서버 정보
            </CardTitle>
            <CardDescription>MCP 서버 연결 정보</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-3 bg-muted rounded-lg">
              <p className="text-xs text-muted-foreground mb-1">MCP Endpoint URL</p>
              <div className="flex items-center justify-between gap-2">
                <code className="text-sm break-all flex-1" data-testid="text-mcp-url">
                  {mcpUrl}
                </code>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={copyMcpUrl}
                  data-testid="button-copy-mcp-url"
                >
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-10 bg-muted rounded-lg animate-pulse" />
                ))}
              </div>
            ) : serverInfo ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                  <span className="text-sm">서버 이름</span>
                  <span className="font-medium">{serverInfo.name}</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                  <span className="text-sm">버전</span>
                  <span className="font-medium">{serverInfo.version}</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                  <span className="text-sm">프로토콜 버전</span>
                  <Badge variant="secondary">{serverInfo.protocolVersion}</Badge>
                </div>
                <div className="flex items-center gap-2 p-3 bg-green-50 dark:bg-green-950/30 rounded-lg">
                  <CheckCircle className="w-4 h-4 text-green-500" />
                  <span className="text-sm text-green-700 dark:text-green-400">MCP 서버 정상 작동 중</span>
                </div>
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <Server className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>서버 정보를 불러올 수 없습니다</p>
              </div>
            )}

            <Button
              variant="outline"
              className="w-full"
              onClick={() => window.open('https://modelcontextprotocol.io', '_blank')}
              data-testid="button-mcp-docs"
            >
              <ExternalLink className="w-4 h-4 mr-2" />
              MCP 문서 보기
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="w-5 h-5 text-primary" />
              Capabilities
            </CardTitle>
            <CardDescription>서버에서 지원하는 기능</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-12 bg-muted rounded-lg animate-pulse" />
                ))}
              </div>
            ) : serverInfo ? (
              <div className="space-y-3">
                <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                  <Wrench className="w-5 h-5 text-primary" />
                  <div className="flex-1">
                    <p className="font-medium">Tools</p>
                    <p className="text-sm text-muted-foreground">실행 가능한 도구</p>
                  </div>
                  <Badge variant={serverInfo.capabilities.tools ? "default" : "secondary"}>
                    {serverInfo.capabilities.tools ? "지원" : "미지원"}
                  </Badge>
                </div>
                <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                  <FileText className="w-5 h-5 text-primary" />
                  <div className="flex-1">
                    <p className="font-medium">Resources</p>
                    <p className="text-sm text-muted-foreground">접근 가능한 리소스</p>
                  </div>
                  <Badge variant={serverInfo.capabilities.resources ? "default" : "secondary"}>
                    {serverInfo.capabilities.resources ? "지원" : "미지원"}
                  </Badge>
                </div>
                <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                  <Zap className="w-5 h-5 text-primary" />
                  <div className="flex-1">
                    <p className="font-medium">Prompts</p>
                    <p className="text-sm text-muted-foreground">프롬프트 템플릿</p>
                  </div>
                  <Badge variant={serverInfo.capabilities.prompts ? "default" : "secondary"}>
                    {serverInfo.capabilities.prompts ? "지원" : "미지원"}
                  </Badge>
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wrench className="w-5 h-5 text-primary" />
            사용 가능한 Tools
          </CardTitle>
          <CardDescription>MCP 클라이언트에서 호출할 수 있는 도구 목록</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-20 bg-muted rounded-lg animate-pulse" />
              ))}
            </div>
          ) : serverInfo?.tools && serverInfo.tools.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2">
              {serverInfo.tools.map((tool) => (
                <div 
                  key={tool.name}
                  className="p-4 bg-muted/30 rounded-lg border border-border hover-elevate"
                  data-testid={`tool-card-${tool.name}`}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <Wrench className="w-4 h-4 text-primary" />
                    <code className="font-medium text-sm">{tool.name}</code>
                  </div>
                  <p className="text-sm text-muted-foreground">{tool.description}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <Wrench className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>등록된 도구가 없습니다</p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-primary" />
            사용 가능한 Resources
          </CardTitle>
          <CardDescription>MCP 클라이언트에서 접근할 수 있는 리소스 목록</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2].map((i) => (
                <div key={i} className="h-20 bg-muted rounded-lg animate-pulse" />
              ))}
            </div>
          ) : serverInfo?.resources && serverInfo.resources.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2">
              {serverInfo.resources.map((resource) => (
                <div 
                  key={resource.uri}
                  className="p-4 bg-muted/30 rounded-lg border border-border hover-elevate"
                  data-testid={`resource-card-${resource.name}`}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <FileText className="w-4 h-4 text-primary" />
                    <span className="font-medium text-sm">{resource.name}</span>
                  </div>
                  <code className="text-xs text-muted-foreground block mb-2">{resource.uri}</code>
                  <p className="text-sm text-muted-foreground">{resource.description}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <FileText className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>등록된 리소스가 없습니다</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
