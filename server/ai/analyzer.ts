import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

export interface AnalysisResult {
  hasEvent: boolean;
  event?: {
    type: "appointment" | "reservation" | "celebration" | "deadline" | "meeting" | "reminder" | "other";
    title: string;
    description?: string;
    eventDate?: string;
    location?: string;
    participants?: string[];
  };
  confidence: number;
  message: string;
}

const SYSTEM_PROMPT = `당신은 KakaoTalk 메시지에서 일정을 감지하는 AI 어시스턴트입니다.

주어진 메시지를 분석하여 다음 유형의 일정을 감지하세요:
- appointment: 약속, 만남
- reservation: 예약 (병원, 식당, 호텔 등)
- celebration: 경조사 (결혼식, 장례식, 생일 등)
- deadline: 마감, 기한
- meeting: 회의, 미팅
- reminder: 리마인더, 알림
- other: 기타 일정

분석 시 다음 정보를 추출하세요:
1. 일정 유형 (type)
2. 제목 (title) - 간결하고 명확하게
3. 설명 (description) - 추가 컨텍스트
4. 일시 (eventDate) - ISO 8601 형식으로 변환 (예: 2025-01-20T19:00:00)
5. 장소 (location)
6. 참석자 (participants) - 배열로

현재 날짜/시간을 기준으로 상대적인 날짜를 절대 날짜로 변환하세요.
예: "내일" → 다음 날 날짜, "다음 주 수요일" → 해당 날짜

응답은 반드시 JSON 형식으로 제공하세요.`;

export async function analyzeMessage(message: string): Promise<AnalysisResult> {
  const now = new Date();
  const currentDateTime = now.toLocaleString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'long',
    hour: '2-digit',
    minute: '2-digit',
  });

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { 
          role: "user", 
          content: `현재 시간: ${currentDateTime}\n\n분석할 메시지:\n"${message}"\n\n다음 JSON 형식으로 응답하세요:\n{\n  "hasEvent": boolean,\n  "event": { "type": string, "title": string, "description": string, "eventDate": string, "location": string, "participants": string[] } | null,\n  "confidence": number (0-1),\n  "message": string\n}`
        },
      ],
      response_format: { type: "json_object" },
      temperature: 0.3,
      max_completion_tokens: 1024,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      return {
        hasEvent: false,
        confidence: 0,
        message: "AI 응답을 받지 못했습니다.",
      };
    }

    const result = JSON.parse(content) as AnalysisResult;
    
    // Validate and normalize event type to prevent invalid types from breaking frontend filters
    const validEventTypes = ["appointment", "reservation", "celebration", "deadline", "meeting", "reminder", "other"] as const;
    if (result.event && result.event.type) {
      if (!validEventTypes.includes(result.event.type as any)) {
        result.event.type = "other";
      }
    }
    
    return result;
  } catch (error) {
    console.error("Message analysis error:", error);
    return {
      hasEvent: false,
      confidence: 0,
      message: `분석 중 오류가 발생했습니다: ${error instanceof Error ? error.message : '알 수 없는 오류'}`,
    };
  }
}
