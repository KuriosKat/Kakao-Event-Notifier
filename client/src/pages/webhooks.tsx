import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Webhook, CheckCircle, AlertCircle, Clock, RefreshCw, Copy, ExternalLink } from "lucide-react";
import { format } from "date-fns";
import { ko } from "date-fns/locale";
import { useToast } from "@/hooks/use-toast";
import type { WebhookLog } from "@shared/schema";

export default function Webhooks() {
  const { toast } = useToast();
  
  const { data: logs = [], isLoading, refetch } = useQuery<WebhookLog[]>({
    queryKey: ['/api/webhooks/logs'],
  });

  const { data: status } = useQuery<{ 
    isActive: boolean; 
    lastReceived: string | null;
    totalReceived: number;
    successRate: number;
  }>({
    queryKey: ['/api/webhooks/status'],
  });

  const webhookUrl = typeof window !== 'undefined' 
    ? `${window.location.origin}/api/kakao/webhook`
    : '';

  const copyWebhookUrl = () => {
    navigator.clipboard.writeText(webhookUrl);
    toast({
      title: "복사됨",
      description: "웹훅 URL이 클립보드에 복사되었습니다.",
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight" data-testid="text-webhooks-title">웹훅 관리</h1>
        <p className="text-muted-foreground">KakaoTalk 웹훅 연결 상태와 수신 기록을 확인하세요.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Webhook className="w-5 h-5 text-primary" />
              웹훅 설정
            </CardTitle>
            <CardDescription>KakaoTalk 개발자 콘솔에서 이 URL을 등록하세요</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-3 bg-muted rounded-lg">
              <div className="flex items-center justify-between gap-2">
                <code className="text-sm break-all flex-1" data-testid="text-webhook-url">
                  {webhookUrl}
                </code>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={copyWebhookUrl}
                  data-testid="button-copy-webhook"
                >
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
            </div>
            
            <div className="flex items-center gap-3 p-4 bg-muted/50 rounded-lg">
              {status?.isActive ? (
                <div className="w-3 h-3 rounded-full bg-status-online animate-pulse" />
              ) : (
                <div className="w-3 h-3 rounded-full bg-status-offline" />
              )}
              <div>
                <p className="font-medium">
                  {status?.isActive ? '웹훅 활성화됨' : '웹훅 비활성'}
                </p>
                <p className="text-sm text-muted-foreground">
                  {status?.lastReceived 
                    ? `마지막 수신: ${format(new Date(status.lastReceived), 'M월 d일 HH:mm', { locale: ko })}`
                    : '아직 수신된 웹훅이 없습니다'}
                </p>
              </div>
            </div>

            <Button
              variant="outline"
              className="w-full"
              onClick={() => window.open('https://developers.kakao.com', '_blank')}
              data-testid="button-kakao-console"
            >
              <ExternalLink className="w-4 h-4 mr-2" />
              KakaoTalk 개발자 콘솔
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-primary" />
              통계
            </CardTitle>
            <CardDescription>웹훅 수신 통계</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-muted/50 rounded-lg text-center">
                <p className="text-2xl font-bold">{status?.totalReceived ?? 0}</p>
                <p className="text-sm text-muted-foreground">전체 수신</p>
              </div>
              <div className="p-4 bg-muted/50 rounded-lg text-center">
                <p className="text-2xl font-bold">{status?.successRate ?? 100}%</p>
                <p className="text-sm text-muted-foreground">성공률</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div>
            <CardTitle>웹훅 로그</CardTitle>
            <CardDescription>최근 수신된 웹훅 기록</CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            data-testid="button-refresh-logs"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            새로고침
          </Button>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-16 bg-muted rounded-lg animate-pulse" />
              ))}
            </div>
          ) : logs.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Webhook className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>웹훅 기록이 없습니다</p>
              <p className="text-sm mt-1">KakaoTalk 채널을 연결하면 메시지가 표시됩니다</p>
            </div>
          ) : (
            <div className="space-y-2">
              {logs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-center gap-4 p-4 bg-muted/30 rounded-lg hover-elevate"
                  data-testid={`webhook-log-detail-${log.id}`}
                >
                  {log.status === 'success' ? (
                    <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                  ) : (
                    <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-medium">{log.eventType}</p>
                      <Badge variant={log.status === 'success' ? 'secondary' : 'destructive'} className="text-xs">
                        {log.status}
                      </Badge>
                    </div>
                    {log.payload && (
                      <p className="text-sm text-muted-foreground truncate mt-1">
                        {log.payload.slice(0, 100)}...
                      </p>
                    )}
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-sm font-medium">{log.responseTime}ms</p>
                    <p className="text-xs text-muted-foreground">
                      {format(new Date(log.createdAt), 'M/d HH:mm:ss', { locale: ko })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
