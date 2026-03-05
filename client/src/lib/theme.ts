import type { Theme } from '@sadik/shared';

const THEME_STORAGE_KEY = 'sadik_theme_id';

export function getStoredThemeId(): string {
  return localStorage.getItem(THEME_STORAGE_KEY) || 'anyutin_light';
}

export function storeThemeId(id: string) {
  localStorage.setItem(THEME_STORAGE_KEY, id);
}

export function applyThemeTokens(tokens: Record<string, string>) {
  const root = document.documentElement;
  for (const [key, value] of Object.entries(tokens)) {
    root.style.setProperty(key, value);
  }
}

export function applyTheme(themes: Theme[], themeId: string) {
  const theme = themes.find((t) => t.id === themeId);
  if (theme) {
    applyThemeTokens(theme.tokens);
    storeThemeId(themeId);
  }
}
