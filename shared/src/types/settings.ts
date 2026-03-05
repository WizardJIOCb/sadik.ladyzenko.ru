export interface Theme {
  id: string;
  title: string;
  tokens: Record<string, string>;
  sortOrder: number;
}

export interface UserSettings {
  themeId: string;
  emailEnabled: boolean;
  pushEnabled: boolean;
  digestDailyEnabled: boolean;
  digestWeeklyEnabled: boolean;
  weatherAlertsEnabled: boolean;
  quietHoursStart: string;
  quietHoursEnd: string;
  timezone: string | null;
}
