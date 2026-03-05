export function OAuthButtons() {
  const handleOAuth = (provider: string) => {
    window.location.href = `/api/auth/oauth/${provider}/start`;
  };

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={() => handleOAuth('google')}
        className="w-full px-4 py-2 border border-border rounded-lg bg-surface text-text hover:bg-surface2 transition-colors cursor-pointer flex items-center justify-center gap-2"
      >
        <svg width="18" height="18" viewBox="0 0 24 24">
          <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
          <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
          <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
          <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
        </svg>
        Войти через Google
      </button>
      <button
        type="button"
        onClick={() => handleOAuth('vkid')}
        className="w-full px-4 py-2 border border-border rounded-lg bg-surface text-text hover:bg-surface2 transition-colors cursor-pointer flex items-center justify-center gap-2"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="#0077FF">
          <path d="M12.785 16.241s.288-.032.436-.194c.136-.148.132-.427.132-.427s-.02-1.304.587-1.496c.6-.189 1.369 1.254 2.185 1.808.617.42 1.086.327 1.086.327l2.183-.03s1.14-.07.6-.964c-.045-.073-.32-.659-1.644-1.864-1.386-1.262-1.2-1.058.468-3.243.834-1.093 1.167-1.76 1.063-2.045-.099-.272-.709-.2-.709-.2l-2.458.015s-.182-.025-.318.056c-.132.079-.217.262-.217.262s-.389 1.036-.908 1.917c-1.095 1.86-1.533 1.96-1.713 1.844-.418-.27-.314-1.085-.314-1.663 0-1.808.274-2.562-.534-2.758-.268-.065-.465-.108-1.15-.115-.879-.009-1.622.003-2.043.209-.28.137-.496.442-.364.46.162.021.53.099.725.365.252.344.243 1.114.243 1.114s.145 2.13-.338 2.394c-.331.18-.785-.188-1.759-1.876-.498-.864-.875-1.82-.875-1.82s-.073-.178-.202-.274c-.157-.116-.376-.153-.376-.153l-2.335.015s-.351.01-.48.163c-.114.136-.009.418-.009.418s1.83 4.282 3.904 6.44c1.9 1.977 4.058 1.847 4.058 1.847h.978z"/>
        </svg>
        Войти через ВКонтакте
      </button>
    </div>
  );
}
