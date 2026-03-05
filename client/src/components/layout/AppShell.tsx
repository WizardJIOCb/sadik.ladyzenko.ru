import { Outlet, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../lib/auth';

export function AppShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-bg flex">
      {/* Sidebar */}
      <aside className="w-56 bg-surface border-r border-border flex flex-col shrink-0">
        <div className="p-4 border-b border-border">
          <Link to="/app" className="text-lg font-bold text-primary no-underline">
            🌱 Sadik
          </Link>
        </div>
        <nav className="flex-1 p-3 flex flex-col gap-1">
          <SidebarLink to="/app" label="Мои сады" />
          <SidebarLink to="/app/settings" label="Настройки" />
        </nav>
        <div className="p-3 border-t border-border">
          <div className="text-sm text-muted-text mb-2 truncate">{user?.name}</div>
          <button
            onClick={handleLogout}
            className="text-sm text-danger hover:underline cursor-pointer bg-transparent border-none p-0"
          >
            Выйти
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}

function SidebarLink({ to, label }: { to: string; label: string }) {
  return (
    <Link
      to={to}
      className="block px-3 py-2 rounded-lg text-sm text-text hover:bg-surface2 transition-colors no-underline"
    >
      {label}
    </Link>
  );
}
