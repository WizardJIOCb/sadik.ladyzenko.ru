import { useState } from 'react';
import { useAuth } from '../../lib/auth';

export function SignupForm() {
  const { signup } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await signup(email, password, name);
    } catch (err: any) {
      setError(err.message || 'Ошибка регистрации');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div>
        <label className="block text-sm text-muted-text mb-1">Имя</label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          className="w-full px-3 py-2 border border-border rounded-lg bg-surface text-text outline-none focus:border-primary"
        />
      </div>
      <div>
        <label className="block text-sm text-muted-text mb-1">Email</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          className="w-full px-3 py-2 border border-border rounded-lg bg-surface text-text outline-none focus:border-primary"
        />
      </div>
      <div>
        <label className="block text-sm text-muted-text mb-1">Пароль</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={6}
          className="w-full px-3 py-2 border border-border rounded-lg bg-surface text-text outline-none focus:border-primary"
        />
      </div>
      {error && <div className="text-sm text-danger">{error}</div>}
      <button
        type="submit"
        disabled={loading}
        className="px-4 py-2 bg-primary text-primary-text rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50 cursor-pointer border-none"
      >
        {loading ? 'Регистрация...' : 'Зарегистрироваться'}
      </button>
    </form>
  );
}
