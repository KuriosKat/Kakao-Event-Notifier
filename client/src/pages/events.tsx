import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar, Search, Filter, MapPin, Users, Clock, CheckCircle } from "lucide-react";
import { format, parseISO } from "date-fns";
import { ko } from "date-fns/locale";
import { useState } from "react";
import type { Event } from "@shared/schema";

const eventTypeLabels: Record<string, string> = {
  appointment: "약속",
  reservation: "예약",
  celebration: "경조사",
  deadline: "마감",
  meeting: "미팅",
  reminder: "리마인더",
  other: "기타",
};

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
    case 'meeting':
      return 'default';
    default:
      return 'secondary';
  }
}

export default function Events() {
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");

  const { data: events = [], isLoading } = useQuery<Event[]>({
    queryKey: ['/api/events'],
  });

  const filteredEvents = events.filter((event) => {
    const matchesSearch = searchQuery === "" || 
      event.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      event.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      event.location?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesType = typeFilter === "all" || event.type === typeFilter;
    
    return matchesSearch && matchesType;
  });

  const sortedEvents = [...filteredEvents].sort((a, b) => {
    if (a.eventDate && b.eventDate) {
      return new Date(b.eventDate).getTime() - new Date(a.eventDate).getTime();
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight" data-testid="text-events-title">이벤트 목록</h1>
        <p className="text-muted-foreground">KakaoTalk에서 감지된 모든 일정과 이벤트를 확인하세요.</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="일정 검색..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
            data-testid="input-search-events"
          />
        </div>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-full sm:w-[180px]" data-testid="select-event-type">
            <Filter className="w-4 h-4 mr-2" />
            <SelectValue placeholder="유형 필터" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">모든 유형</SelectItem>
            <SelectItem value="appointment">약속</SelectItem>
            <SelectItem value="reservation">예약</SelectItem>
            <SelectItem value="celebration">경조사</SelectItem>
            <SelectItem value="deadline">마감</SelectItem>
            <SelectItem value="meeting">미팅</SelectItem>
            <SelectItem value="reminder">리마인더</SelectItem>
            <SelectItem value="other">기타</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i} className="h-48 animate-pulse">
              <CardContent className="p-6 space-y-4">
                <div className="h-4 bg-muted rounded w-3/4" />
                <div className="h-3 bg-muted rounded w-1/2" />
                <div className="h-3 bg-muted rounded w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : sortedEvents.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <Calendar className="w-16 h-16 text-muted-foreground/50 mb-4" />
            <h3 className="text-lg font-medium mb-2">이벤트가 없습니다</h3>
            <p className="text-muted-foreground text-center max-w-md">
              {searchQuery || typeFilter !== "all" 
                ? "검색 조건에 맞는 이벤트가 없습니다."
                : "KakaoTalk 메시지에서 약속, 예약, 경조사 등의 일정이 자동으로 감지됩니다."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {sortedEvents.map((event) => (
            <Card 
              key={event.id} 
              className="hover-elevate group"
              data-testid={`event-detail-${event.id}`}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <CardTitle className="text-base truncate">{event.title}</CardTitle>
                    <CardDescription className="truncate">
                      {event.description || "설명 없음"}
                    </CardDescription>
                  </div>
                  <Badge variant={getEventTypeBadgeVariant(event.type)} className="flex-shrink-0">
                    {eventTypeLabels[event.type] || event.type}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {event.eventDate && (
                  <div className="flex items-center gap-2 text-sm">
                    <Clock className="w-4 h-4 text-muted-foreground" />
                    <span>{format(parseISO(event.eventDate as unknown as string), 'yyyy년 M월 d일 (EEE) a h:mm', { locale: ko })}</span>
                  </div>
                )}
                {event.location && (
                  <div className="flex items-center gap-2 text-sm">
                    <MapPin className="w-4 h-4 text-muted-foreground" />
                    <span className="truncate">{event.location}</span>
                  </div>
                )}
                {event.participants && event.participants.length > 0 && (
                  <div className="flex items-center gap-2 text-sm">
                    <Users className="w-4 h-4 text-muted-foreground" />
                    <span className="truncate">{event.participants.join(", ")}</span>
                  </div>
                )}
                <div className="flex items-center justify-between pt-2 border-t border-border">
                  <span className="text-xs text-muted-foreground">
                    {format(new Date(event.createdAt), 'M월 d일 HH:mm 감지', { locale: ko })}
                  </span>
                  {event.isConfirmed && (
                    <div className="flex items-center gap-1 text-xs text-green-600">
                      <CheckCircle className="w-3 h-3" />
                      확인됨
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
