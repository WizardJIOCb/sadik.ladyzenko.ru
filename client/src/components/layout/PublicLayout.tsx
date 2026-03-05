import { Outlet, Link } from 'react-router-dom';

export function PublicLayout() {
  return (
    <div className="min-h-screen bg-bg">
      <header className="border-b border-border bg-surface">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link to="/" className="text-xl font-bold text-primary no-underline">
            🌱 Sadik
          </Link>
          <nav className="flex gap-3">
            <Link
              to="/login"
              className="px-4 py-2 text-sm text-text hover:text-primary transition-colors no-underline"
            >
              Войти
            </Link>
            <Link
              to="/signup"
              className="px-4 py-2 text-sm bg-primary text-primary-text rounded-lg hover:opacity-90 transition-opacity no-underline"
            >
              Регистрация
            </Link>
          </nav>
        </div>
      </header>
      <Outlet />
    </div>
  );
}
