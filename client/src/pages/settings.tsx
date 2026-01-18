import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Settings as SettingsIcon, Bell, Globe, Shield, Save } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Settings() {
  const { toast } = useToast();
  const [settings, setSettings] = useState({
    kakaoAdminKey: "",
    enableNotifications: true,
    autoDetect: true,
    language: "ko",
  });

  const handleSave = () => {
    toast({
      title: "설정 저장됨",
      description: "변경사항이 저장되었습니다.",
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight" data-testid="text-settings-title">설정</h1>
        <p className="text-muted-foreground">KakaoMCP 서버 설정을 관리하세요.</p>
      </div>

      <div className="grid gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-primary" />
              KakaoTalk API 설정
            </CardTitle>
            <CardDescription>KakaoTalk 연동을 위한 API 키 설정</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="adminKey">Admin Key</Label>
              <Input
                id="adminKey"
                type="password"
                placeholder="••••••••••••••••"
                value={settings.kakaoAdminKey}
                onChange={(e) => setSettings({ ...settings, kakaoAdminKey: e.target.value })}
                data-testid="input-admin-key"
              />
              <p className="text-xs text-muted-foreground">
                KakaoTalk 개발자 콘솔에서 Admin Key를 발급받으세요.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="w-5 h-5 text-primary" />
              알림 설정
            </CardTitle>
            <CardDescription>이벤트 감지 및 알림 설정</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>알림 활성화</Label>
                <p className="text-sm text-muted-foreground">새로운 일정 감지 시 알림 받기</p>
              </div>
              <Switch
                checked={settings.enableNotifications}
                onCheckedChange={(checked) => setSettings({ ...settings, enableNotifications: checked })}
                data-testid="switch-notifications"
              />
            </div>
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>자동 감지</Label>
                <p className="text-sm text-muted-foreground">웹훅 수신 시 자동으로 일정 분석</p>
              </div>
              <Switch
                checked={settings.autoDetect}
                onCheckedChange={(checked) => setSettings({ ...settings, autoDetect: checked })}
                data-testid="switch-auto-detect"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Globe className="w-5 h-5 text-primary" />
              언어 및 지역
            </CardTitle>
            <CardDescription>언어 및 시간대 설정</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>기본 언어</Label>
              <div className="flex gap-2">
                <Button
                  variant={settings.language === "ko" ? "default" : "outline"}
                  onClick={() => setSettings({ ...settings, language: "ko" })}
                  data-testid="button-lang-ko"
                >
                  한국어
                </Button>
                <Button
                  variant={settings.language === "en" ? "default" : "outline"}
                  onClick={() => setSettings({ ...settings, language: "en" })}
                  data-testid="button-lang-en"
                >
                  English
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button onClick={handleSave} data-testid="button-save-settings">
            <Save className="w-4 h-4 mr-2" />
            설정 저장
          </Button>
        </div>
      </div>
    </div>
  );
}
