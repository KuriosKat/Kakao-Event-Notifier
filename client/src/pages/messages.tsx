import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { MessageSquare, Send, Sparkles, Calendar, MapPin, Clock, AlertCircle } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface AnalysisResult {
  hasEvent: boolean;
  event?: {
    type: string;
    title: string;
    description?: string;
    eventDate?: string;
    location?: string;
    participants?: string[];
  };
  confidence: number;
  message: string;
}

export default function Messages() {
  const [messageInput, setMessageInput] = useState("");
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const analyzeMutation = useMutation({
    mutationFn: async (message: string) => {
      const response = await apiRequest("POST", "/api/analyze", { message });
      return response as AnalysisResult;
    },
    onSuccess: (data) => {
      setAnalysisResult(data);
      if (data.hasEvent && data.event) {
        toast({
          title: "일정이 감지되었습니다!",
          description: `${data.event.title} - ${data.event.type}`,
        });
        queryClient.invalidateQueries({ queryKey: ['/api/events'] });
      }
    },
    onError: () => {
      toast({
        title: "분석 실패",
        description: "메시지 분석 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    },
  });

  const handleAnalyze = () => {
    if (!messageInput.trim()) return;
    analyzeMutation.mutate(messageInput);
  };

  const sampleMessages = [
    "내일 저녁 7시에 강남역에서 친구들이랑 저녁 약속 있어",
    "다음 주 수요일 오후 2시에 치과 예약했어",
    "이번 토요일 친구 결혼식이야. 장소는 그랜드 하얏트 호텔",
    "금요일까지 보고서 제출해야 해",
    "12월 25일 크리스마스 파티 가자~",
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight" data-testid="text-messages-title">메시지 분석</h1>
        <p className="text-muted-foreground">KakaoTalk 메시지를 입력하면 AI가 일정을 자동으로 감지합니다.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-primary" />
              메시지 입력
            </CardTitle>
            <CardDescription>분석할 KakaoTalk 메시지를 입력하세요</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Textarea
              placeholder="예: 내일 저녁 7시에 강남역에서 저녁 약속 있어"
              value={messageInput}
              onChange={(e) => setMessageInput(e.target.value)}
              className="min-h-[120px] resize-none"
              data-testid="textarea-message-input"
            />
            <Button 
              onClick={handleAnalyze}
              disabled={!messageInput.trim() || analyzeMutation.isPending}
              className="w-full"
              data-testid="button-analyze"
            >
              {analyzeMutation.isPending ? (
                <>
                  <Sparkles className="w-4 h-4 mr-2 animate-pulse" />
                  분석 중...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  AI로 분석하기
                </>
              )}
            </Button>

            <div className="pt-4 border-t border-border">
              <p className="text-sm text-muted-foreground mb-3">샘플 메시지:</p>
              <div className="flex flex-wrap gap-2">
                {sampleMessages.map((msg, idx) => (
                  <Button
                    key={idx}
                    variant="outline"
                    size="sm"
                    onClick={() => setMessageInput(msg)}
                    className="text-xs"
                    data-testid={`button-sample-${idx}`}
                  >
                    {msg.slice(0, 20)}...
                  </Button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary" />
              분석 결과
            </CardTitle>
            <CardDescription>AI가 감지한 일정 정보</CardDescription>
          </CardHeader>
          <CardContent>
            {analysisResult ? (
              analysisResult.hasEvent && analysisResult.event ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Badge variant="default" className="text-sm">
                      일정 감지됨
                    </Badge>
                    <span className="text-sm text-muted-foreground">
                      신뢰도: {Math.round(analysisResult.confidence * 100)}%
                    </span>
                  </div>
                  
                  <div className="p-4 bg-muted/50 rounded-lg space-y-3">
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary">{analysisResult.event.type}</Badge>
                      <h3 className="font-semibold">{analysisResult.event.title}</h3>
                    </div>
                    
                    {analysisResult.event.description && (
                      <p className="text-sm text-muted-foreground">{analysisResult.event.description}</p>
                    )}
                    
                    <div className="grid gap-2 pt-2">
                      {analysisResult.event.eventDate && (
                        <div className="flex items-center gap-2 text-sm">
                          <Clock className="w-4 h-4 text-muted-foreground" />
                          <span>{analysisResult.event.eventDate}</span>
                        </div>
                      )}
                      {analysisResult.event.location && (
                        <div className="flex items-center gap-2 text-sm">
                          <MapPin className="w-4 h-4 text-muted-foreground" />
                          <span>{analysisResult.event.location}</span>
                        </div>
                      )}
                      {analysisResult.event.participants && analysisResult.event.participants.length > 0 && (
                        <div className="flex items-center gap-2 text-sm">
                          <Calendar className="w-4 h-4 text-muted-foreground" />
                          <span>{analysisResult.event.participants.join(", ")}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <p className="text-sm text-muted-foreground">{analysisResult.message}</p>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <AlertCircle className="w-12 h-12 text-muted-foreground/50 mb-3" />
                  <p className="text-muted-foreground">일정이 감지되지 않았습니다</p>
                  <p className="text-sm text-muted-foreground mt-1">{analysisResult.message}</p>
                </div>
              )
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <Sparkles className="w-12 h-12 text-muted-foreground/50 mb-3" />
                <p className="text-muted-foreground">메시지를 입력하고 분석 버튼을 눌러주세요</p>
                <p className="text-sm text-muted-foreground mt-1">
                  약속, 예약, 경조사 등의 일정을 자동으로 감지합니다
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
