import { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api';
import { applyTheme, getStoredThemeId, storeThemeId } from '../lib/theme';
import type { Theme, UserSettings, OAuthConnection } from '@sadik/shared';

export function Settings() {
  const [themes, setThemes] = useState<Theme[]>([]);
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [connections, setConnections] = useState<OAuthConnection[]>([]);
  const [currentTheme, setCurrentTheme] = useState(getStoredThemeId());
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const [themesRes, settingsRes, connRes] = await Promise.all([
        apiFetch<{ themes: Theme[] }>('/app/settings/themes'),
        apiFetch<{ settings: UserSettings }>('/app/settings'),
        apiFetch<{ connections: OAuthConnection[] }>('/app/account/connections'),
      ]);
      setThemes(themesRes.themes);
      setSettings(settingsRes.settings);
      setConnections(connRes.connections);
      setCurrentTheme(settingsRes.settings.themeId);
      applyTheme(themesRes.themes, settingsRes.settings.themeId);
    })();
  }, []);

  const handleThemeChange = async (themeId: string) => {
    setCurrentTheme(themeId);
    applyTheme(themes, themeId);
    await apiFetch('/app/settings', {
      method: 'PATCH',
      body: JSON.stringify({ themeId }),
    });
  };

  const handleToggle = async (field: string, value: boolean) => {
    if (!settings) return;
    setSaving(true);
    const updated = { ...settings, [field]: value };
    setSettings(updated);
    await apiFetch('/app/settings', {
      method: 'PATCH',
      body: JSON.stringify({ [field]: value }),
    });
    setSaving(false);
  };

  const handleDisconnect = async (provider: string) => {
    try {
      await apiFetch(`/app/account/connections/${provider}/disconnect`, { method: 'POST' });
      setConnections((prev) =>
        prev.map((c) => (c.provider === provider ? { ...c, connected: false, providerEmail: null, createdAt: null } : c)),
      );
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleConnect = (provider: string) => {
    window.location.href = `/api/auth/oauth/${provider}/start`;
  };

  return (
    <div className="max-w-2xl mx-auto p-6">
      <h1 className="text-2xl font-bold text-text mb-6">Настройки</h1>

      {/* Themes */}
      <section className="mb-8">
        <h2 className="text-lg font-semibold text-text mb-3">Тема оформления</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {themes.map((theme) => (
            <button
              key={theme.id}
              onClick={() => handleThemeChange(theme.id)}
              className={`p-4 rounded-xl border-2 transition-all cursor-pointer text-left ${
                currentTheme === theme.id
                  ? 'border-primary shadow-md'
                  : 'border-border hover:border-primary/50'
              }`}
              style={{ backgroundColor: theme.tokens['--bg'] }}
            >
              <div className="flex gap-1 mb-2">
                <div className="w-4 h-4 rounded-full" style={{ backgroundColor: theme.tokens['--primary'] }} />
                <div className="w-4 h-4 rounded-full" style={{ backgroundColor: theme.tokens['--secondary'] }} />
                <div className="w-4 h-4 rounded-full" style={{ backgroundColor: theme.tokens['--accent'] }} />
              </div>
              <div className="text-sm font-medium" style={{ color: theme.tokens['--text'] }}>
                {theme.title}
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Connected Accounts */}
      <section className="mb-8">
        <h2 className="text-lg font-semibold text-text mb-3">Подключённые аккаунты</h2>
        <div className="flex flex-col gap-3">
          {connections.map((conn) => (
            <div key={conn.provider} className="flex items-center justify-between p-4 bg-surface rounded-xl border border-border">
              <div>
                <div className="font-medium text-text">
                  {conn.provider === 'google' ? 'Google' : 'ВКонтакте'}
                </div>
                {conn.connected && conn.providerEmail && (
                  <div className="text-sm text-muted-text">{conn.providerEmail}</div>
                )}
              </div>
              {conn.connected ? (
                <button
                  onClick={() => handleDisconnect(conn.provider)}
                  className="px-3 py-1.5 text-sm border border-danger text-danger rounded-lg hover:bg-danger hover:text-white transition-colors cursor-pointer bg-transparent"
                >
                  Отключить
                </button>
              ) : (
                <button
                  onClick={() => handleConnect(conn.provider)}
                  className="px-3 py-1.5 text-sm border border-primary text-primary rounded-lg hover:bg-primary hover:text-primary-text transition-colors cursor-pointer bg-transparent"
                >
                  Подключить
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Notification Settings */}
      <section className="mb-8">
        <h2 className="text-lg font-semibold text-text mb-3">Уведомления</h2>
        {settings && (
          <div className="flex flex-col gap-3">
            <ToggleRow
              label="Email-уведомления"
              checked={settings.emailEnabled}
              onChange={(v) => handleToggle('emailEnabled', v)}
            />
            <ToggleRow
              label="Push-уведомления"
              checked={settings.pushEnabled}
              onChange={(v) => handleToggle('pushEnabled', v)}
              disabled
            />
            <ToggleRow
              label="Ежедневный дайджест"
              checked={settings.digestDailyEnabled}
              onChange={(v) => handleToggle('digestDailyEnabled', v)}
            />
            <ToggleRow
              label="Еженедельный дайджест"
              checked={settings.digestWeeklyEnabled}
              onChange={(v) => handleToggle('digestWeeklyEnabled', v)}
            />
            <ToggleRow
              label="Погодные оповещения"
              checked={settings.weatherAlertsEnabled}
              onChange={(v) => handleToggle('weatherAlertsEnabled', v)}
            />
          </div>
        )}
      </section>
    </div>
  );
}

function ToggleRow({
  label,
  checked,
  onChange,
  disabled = false,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label className="flex items-center justify-between p-3 bg-surface rounded-lg border border-border cursor-pointer">
      <span className={`text-sm ${disabled ? 'text-muted-text' : 'text-text'}`}>{label}</span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        disabled={disabled}
        className="w-5 h-5 accent-[var(--primary)]"
      />
    </label>
  );
}
