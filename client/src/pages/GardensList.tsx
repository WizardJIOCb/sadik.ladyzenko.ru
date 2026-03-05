import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../lib/api';
import type { Garden } from '@sadik/shared';

export function GardensList() {
  const [gardens, setGardens] = useState<Garden[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [creating, setCreating] = useState(false);

  const load = async () => {
    const data = await apiFetch<{ gardens: Garden[] }>('/app/gardens');
    setGardens(data.gardens);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    await apiFetch('/app/gardens', {
      method: 'POST',
      body: JSON.stringify({ title, description: description || null }),
    });
    setTitle('');
    setDescription('');
    setShowCreate(false);
    setCreating(false);
    await load();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Удалить сад? Все планы будут удалены.')) return;
    await apiFetch(`/app/gardens/${id}`, { method: 'DELETE' });
    await load();
  };

  if (loading) return <div className="p-6 text-muted-text">Загрузка...</div>;

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-text">Мои сады</h1>
        <button
          onClick={() => setShowCreate(true)}
          className="px-4 py-2 bg-primary text-primary-text rounded-lg hover:opacity-90 transition-opacity cursor-pointer border-none"
        >
          + Создать сад
        </button>
      </div>

      {showCreate && (
        <div className="mb-6 p-4 bg-surface rounded-xl border border-border">
          <form onSubmit={handleCreate} className="flex flex-col gap-3">
            <input
              type="text"
              placeholder="Название сада"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className="px-3 py-2 border border-border rounded-lg bg-bg text-text outline-none focus:border-primary"
            />
            <textarea
              placeholder="Описание (необязательно)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              className="px-3 py-2 border border-border rounded-lg bg-bg text-text outline-none focus:border-primary resize-none"
            />
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={creating}
                className="px-4 py-2 bg-primary text-primary-text rounded-lg hover:opacity-90 cursor-pointer border-none disabled:opacity-50"
              >
                {creating ? 'Создание...' : 'Создать'}
              </button>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="px-4 py-2 border border-border rounded-lg text-text hover:bg-surface2 cursor-pointer bg-transparent"
              >
                Отмена
              </button>
            </div>
          </form>
        </div>
      )}

      {gardens.length === 0 ? (
        <div className="text-center py-12 text-muted-text">
          <p className="text-lg mb-2">У вас пока нет садов</p>
          <p className="text-sm">Создайте первый сад, чтобы начать планирование</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {gardens.map((garden) => (
            <div key={garden.id} className="p-4 bg-surface rounded-xl border border-border hover:shadow-md transition-shadow">
              <Link
                to={`/app/g/${garden.id}`}
                className="block no-underline"
              >
                <h3 className="text-lg font-semibold text-text mb-1">{garden.title}</h3>
                {garden.description && (
                  <p className="text-sm text-muted-text mb-2 line-clamp-2">{garden.description}</p>
                )}
                <div className="flex items-center gap-2 text-xs text-muted-text">
                  <span className={`px-2 py-0.5 rounded-full ${
                    garden.visibility === 'public' ? 'bg-green-100 text-green-700' :
                    garden.visibility === 'unlisted' ? 'bg-yellow-100 text-yellow-700' :
                    'bg-gray-100 text-gray-600'
                  }`}>
                    {garden.visibility === 'public' ? 'Публичный' :
                     garden.visibility === 'unlisted' ? 'По ссылке' : 'Приватный'}
                  </span>
                </div>
              </Link>
              <div className="mt-3 pt-3 border-t border-border flex gap-2">
                <button
                  onClick={() => handleDelete(garden.id)}
                  className="text-xs text-danger hover:underline cursor-pointer bg-transparent border-none p-0"
                >
                  Удалить
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
