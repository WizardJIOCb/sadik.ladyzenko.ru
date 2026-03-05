import { Link, useNavigate } from 'react-router-dom';
import { LoginForm } from '../components/auth/LoginForm';
import { OAuthButtons } from '../components/auth/OAuthButtons';
import { useAuth } from '../lib/auth';
import { useEffect } from 'react';

export function Login() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthenticated) navigate('/app', { replace: true });
  }, [isAuthenticated, navigate]);

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <h1 className="text-2xl font-bold text-text mb-6 text-center">Вход</h1>
      <div className="bg-surface p-6 rounded-xl border border-border">
        <LoginForm />
        <div className="my-4 flex items-center gap-3">
          <div className="flex-1 h-px bg-border" />
          <span className="text-sm text-muted-text">или</span>
          <div className="flex-1 h-px bg-border" />
        </div>
        <OAuthButtons />
        <p className="text-sm text-muted-text text-center mt-4">
          Нет аккаунта?{' '}
          <Link to="/signup" className="text-primary hover:underline">
            Зарегистрироваться
          </Link>
        </p>
      </div>
    </div>
  );
}
