import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { apiFetch } from '../lib/api';
import { PlanObjectShape } from '../features/editor/components/PlanObjectShape';
import type { Garden, Plan, PlanObject } from '@sadik/shared';

export function PublicPlanPage() {
  const { gardenSlug, planSlug } = useParams<{
    gardenSlug: string;
    planSlug: string;
  }>();
  const [garden, setGarden] = useState<Garden | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [objects, setObjects] = useState<PlanObject[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!gardenSlug || !planSlug) return;
    (async () => {
      try {
        const res = await apiFetch<{
          garden: Garden;
          plan: Plan;
          objects: PlanObject[];
        }>(`/gardens/${gardenSlug}/plans/${planSlug}`);
        setGarden(res.garden);
        setPlan(res.plan);
        setObjects(res.objects);
      } catch {
        setError('План не найден или является приватным');
      } finally {
        setLoading(false);
      }
    })();
  }, [gardenSlug, planSlug]);

  if (loading) return <div className="p-6 text-muted-text">Загрузка...</div>;
  if (error || !plan || !garden)
    return <div className="p-6 text-danger">{error || 'Не найдено'}</div>;

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="mb-4">
        <Link
          to={`/g/${gardenSlug}`}
          className="text-sm text-primary hover:underline no-underline"
        >
          &larr; {garden.title}
        </Link>
      </div>

      <h1 className="text-2xl font-bold text-text mb-2">{plan.title}</h1>
      {plan.description && (
        <p className="text-muted-text mb-4">{plan.description}</p>
      )}

      <div className="text-sm text-muted-text mb-6">
        {plan.widthM} x {plan.heightM} м
        {plan.locationLabel && ` — ${plan.locationLabel}`}
      </div>

      {/* Read-only SVG view of the plan */}
      <div className="border border-border rounded-xl bg-white p-4 overflow-auto">
        <svg
          viewBox={`0 0 ${plan.widthM} ${plan.heightM}`}
          style={{ width: '100%', maxHeight: '70vh' }}
          preserveAspectRatio="xMidYMid meet"
        >
          <rect
            width={plan.widthM}
            height={plan.heightM}
            fill="#fafafa"
            stroke="#ddd"
            strokeWidth={0.05}
          />

          {/* Grid lines */}
          {Array.from(
            { length: Math.floor(plan.widthM / plan.gridStepM) },
            (_, i) => (
              <line
                key={`v${i}`}
                x1={(i + 1) * plan.gridStepM}
                y1={0}
                x2={(i + 1) * plan.gridStepM}
                y2={plan.heightM}
                stroke="#eee"
                strokeWidth={0.02}
              />
            ),
          )}
          {Array.from(
            { length: Math.floor(plan.heightM / plan.gridStepM) },
            (_, i) => (
              <line
                key={`h${i}`}
                x1={0}
                y1={(i + 1) * plan.gridStepM}
                x2={plan.widthM}
                y2={(i + 1) * plan.gridStepM}
                stroke="#eee"
                strokeWidth={0.02}
              />
            ),
          )}

          {objects.map((obj) => (
            <PlanObjectShape
              key={obj.id}
              object={obj}
              isSelected={false}
              onPointerDown={() => {}}
              onClick={() => {}}
            />
          ))}
        </svg>
      </div>

      <div className="mt-4 text-xs text-muted-text text-center">
        sadik.ladyzenko.ru
      </div>
    </div>
  );
}
