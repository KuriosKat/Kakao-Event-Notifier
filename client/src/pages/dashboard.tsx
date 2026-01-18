import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar, MessageSquare, CheckCircle, AlertCircle, Clock, TrendingUp } from "lucide-react";
import { format, isToday, isTomorrow, parseISO } from "date-fns";
import { ko } from "date-fns/locale";
import type { Event, WebhookLog } from "@shared/schema";

function StatCard({ 
  title, 
  value, 
  description, 
  icon: Icon, 
  trend 
}: { 
  title: string; 
  value: string | number; 
  description: string; 
  icon: React.ElementType;
  trend?: { value: number; positive: boolean };
}) {
  return (
    <Card className="hover-elevate">
      <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        <div className="flex items-center gap-2 mt-1">
          <p className="text-xs text-muted-foreground">{description}</p>
          {trend && (
            <span className={`text-xs flex items-center gap-0.5 ${trend.positive ? 'text-green-600' : 'text-red-500'}`}>
              <TrendingUp className={`w-3 h-3 ${!trend.positive && 'rotate-180'}`} />
              {trend.value}%
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function getEventTypeBadgeVariant(type: string) {
  switch (type) {
    case 'appointment':
      return 'default';
    case 'reservation':
      return 'secondary';
    case 'celebration':
      return 'outline';
    case 'deadline':
      return 'destructive';
    default:
      return 'secondary';
  }
}

function formatEventDate(dateStr: string | Date | null) {
  if (!dateStr) return '날짜 미정';
  const date = typeof dateStr === 'string' ? parseISO(dateStr) : dateStr;
  if (isToday(date)) return '오늘';
  if (isTomorrow(date)) return '내일';
  return format(date, 'M월 d일 (EEE)', { locale: ko });
}

export default function Dashboard() {
  const { data: events = [], isLoading: eventsLoading } = useQuery<Event[]>({
    queryKey: ['/api/events'],
  });

  const { data: webhookLogs = [], isLoading: webhooksLoading } = useQuery<WebhookLog[]>({
    queryKey: ['/api/webhooks/logs'],
  });

  const { data: stats } = useQuery<{ 
    totalEvents: number; 
    todayEvents: number; 
    weekEvents: number;
    successRate: number;
  }>({
    queryKey: ['/api/stats'],
  });

  const upcomingEvents = events
    .filter(e => e.eventDate && new Date(e.eventDate) >= new Date())
    .sort((a, b) => new Date(a.eventDate!).getTime() - new Date(b.eventDate!).getTime())
    .slice(0, 5);

  const recentWebhooks = webhookLogs.slice(0, 5);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight" data-testid="text-dashboard-title">Dashboard</h1>
        <p className="text-muted-foreground">KakaoTalk 메시지에서 자동으로 감지된 일정을 확인하세요.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="전체 이벤트"
          value={stats?.totalEvents ?? events.length}
          description="감지된 총 일정"
          icon={Calendar}
          trend={{ value: 12, positive: true }}
        />
        <StatCard
          title="오늘 일정"
          value={stats?.todayEvents ?? upcomingEvents.filter(e => e.eventDate && isToday(new Date(e.eventDate))).length}
          description="오늘 예정된 일정"
          icon={Clock}
        />
        <StatCard
          title="이번 주"
          value={stats?.weekEvents ?? 0}
          description="이번 주 일정"
          icon={MessageSquare}
        />
        <StatCard
          title="웹훅 성공률"
          value={`${stats?.successRate ?? 100}%`}
          description="최근 24시간"
          icon={CheckCircle}
          trend={{ value: 2, positive: true }}
        />
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-primary" />
              다가오는 일정
            </CardTitle>
            <CardDescription>자동으로 감지된 예정 일정</CardDescription>
          </CardHeader>
          <CardContent>
            {eventsLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-16 bg-muted rounded-lg animate-pulse" />
                ))}
              </div>
            ) : upcomingEvents.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Calendar className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>감지된 일정이 없습니다</p>
                <p className="text-sm">KakaoTalk 메시지에서 일정을 자동으로 감지합니다</p>
              </div>
            ) : (
              <div className="space-y-3">
                {upcomingEvents.map((event) => (
                  <div 
                    key={event.id} 
                    className="flex items-center gap-4 p-3 rounded-lg bg-muted/50 hover-elevate"
                    data-testid={`event-card-${event.id}`}
                  >
                    <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <Calendar className="w-5 h-5 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h4 className="font-medium truncate">{event.title}</h4>
                        <Badge variant={getEventTypeBadgeVariant(event.type)} className="text-xs">
                          {event.type}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground truncate">
                        {event.location || event.description || '상세 정보 없음'}
                      </p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-sm font-medium">{formatEventDate(event.eventDate)}</p>
                      {event.eventDate && (
                        <p className="text-xs text-muted-foreground">
                          {format(new Date(event.eventDate), 'a h:mm', { locale: ko })}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-primary" />
              최근 웹훅 로그
            </CardTitle>
            <CardDescription>KakaoTalk 웹훅 수신 기록</CardDescription>
          </CardHeader>
          <CardContent>
            {webhooksLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-12 bg-muted rounded-lg animate-pulse" />
                ))}
              </div>
            ) : recentWebhooks.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <MessageSquare className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>웹훅 기록이 없습니다</p>
                <p className="text-sm">KakaoTalk 채널을 연결하면 메시지가 표시됩니다</p>
              </div>
            ) : (
              <div className="space-y-2">
                {recentWebhooks.map((log) => (
                  <div 
                    key={log.id}
                    className="flex items-center gap-3 p-2 rounded-lg hover-elevate"
                    data-testid={`webhook-log-${log.id}`}
                  >
                    {log.status === 'success' ? (
                      <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{log.eventType}</p>
                      <p className="text-xs text-muted-foreground">
                        {log.responseTime}ms
                      </p>
                    </div>
                    <p className="text-xs text-muted-foreground flex-shrink-0">
                      {format(new Date(log.createdAt), 'HH:mm:ss')}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
