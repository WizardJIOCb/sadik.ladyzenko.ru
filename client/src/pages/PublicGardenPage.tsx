import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { apiFetch } from '../lib/api';
import type { Garden, Plan } from '@sadik/shared';

export function PublicGardenPage() {
  const { gardenSlug } = useParams<{ gardenSlug: string }>();
  const [garden, setGarden] = useState<Garden | null>(null);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!gardenSlug) return;
    (async () => {
      try {
        const res = await apiFetch<{ garden: Garden; plans: Plan[] }>(
          `/gardens/${gardenSlug}`,
        );
        setGarden(res.garden);
        setPlans(res.plans);
      } catch {
        setError('Сад не найден или является приватным');
      } finally {
        setLoading(false);
      }
    })();
  }, [gardenSlug]);

  if (loading) return <div className="p-6 text-muted-text">Загрузка...</div>;
  if (error || !garden)
    return <div className="p-6 text-danger">{error || 'Не найдено'}</div>;

  return (
    <div className="max-w-3xl mx-auto p-6">
      <h1 className="text-2xl font-bold text-text mb-2">{garden.title}</h1>
      {garden.description && (
        <p className="text-muted-text mb-6">{garden.description}</p>
      )}

      <div className="flex gap-4 text-sm text-muted-text mb-8">
        <span>Просмотров: {garden.totalViews}</span>
        {garden.ratingCount > 0 && (
          <span>
            Рейтинг: {garden.ratingAvg.toFixed(1)} ({garden.ratingCount})
          </span>
        )}
      </div>

      <h2 className="text-lg font-semibold text-text mb-4">Планы</h2>
      {plans.length === 0 ? (
        <p className="text-muted-text">Планов пока нет</p>
      ) : (
        <div className="grid gap-3">
          {plans.map((plan) => (
            <Link
              key={plan.id}
              to={`/g/${gardenSlug}/p/${plan.slug}`}
              className="block p-4 rounded-xl border border-border bg-surface hover:bg-surface2 transition-colors no-underline"
            >
              <div className="font-medium text-text">{plan.title}</div>
              <div className="text-sm text-muted-text mt-1">
                {plan.widthM} x {plan.heightM} м
              </div>
              {plan.description && (
                <div className="text-sm text-muted-text mt-1">
                  {plan.description}
                </div>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
