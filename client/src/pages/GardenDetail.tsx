import { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { apiFetch } from '../lib/api';
import type { Garden, Plan, PlanTemplate } from '@sadik/shared';

export function GardenDetail() {
  const { gardenId } = useParams<{ gardenId: string }>();
  const navigate = useNavigate();
  const [garden, setGarden] = useState<Garden | null>(null);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [templates, setTemplates] = useState<PlanTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [templateId, setTemplateId] = useState('');
  const [widthM, setWidthM] = useState(20);
  const [heightM, setHeightM] = useState(12);
  const [creating, setCreating] = useState(false);

  const load = async () => {
    const [gardenRes, plansRes, templatesRes] = await Promise.all([
      apiFetch<{ garden: Garden }>(`/app/gardens/${gardenId}`),
      apiFetch<{ plans: Plan[] }>(`/app/gardens/${gardenId}/plans`),
      apiFetch<{ templates: PlanTemplate[] }>('/app/plan-templates'),
    ]);
    setGarden(gardenRes.garden);
    setPlans(plansRes.plans);
    setTemplates(templatesRes.templates);
    setLoading(false);
  };

  useEffect(() => { load(); }, [gardenId]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    const body: Record<string, unknown> = { title, widthM, heightM };
    if (templateId) body.templateId = templateId;
    await apiFetch(`/app/gardens/${gardenId}/plans`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
    setTitle('');
    setTemplateId('');
    setShowCreate(false);
    setCreating(false);
    await load();
  };

  const handleDeletePlan = async (planId: string) => {
    if (!confirm('Удалить план?')) return;
    await apiFetch(`/app/gardens/${gardenId}/plans/${planId}`, { method: 'DELETE' });
    await load();
  };

  const handleSelectTemplate = (tplId: string) => {
    setTemplateId(tplId);
    const tpl = templates.find((t) => t.id === tplId);
    if (tpl) {
      setWidthM(tpl.canvas.widthM);
      setHeightM(tpl.canvas.heightM);
    }
  };

  if (loading) return <div className="p-6 text-muted-text">Загрузка...</div>;
  if (!garden) return <div className="p-6 text-danger">Сад не найден</div>;

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-2">
        <Link to="/app" className="text-sm text-primary hover:underline">&larr; Мои сады</Link>
      </div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-text">{garden.title}</h1>
        <button
          onClick={() => setShowCreate(true)}
          className="px-4 py-2 bg-primary text-primary-text rounded-lg hover:opacity-90 cursor-pointer border-none"
        >
          + Создать план
        </button>
      </div>
      {garden.description && <p className="text-muted-text mb-6">{garden.description}</p>}

      {showCreate && (
        <div className="mb-6 p-4 bg-surface rounded-xl border border-border">
          <form onSubmit={handleCreate} className="flex flex-col gap-3">
            <input
              type="text"
              placeholder="Название плана"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className="px-3 py-2 border border-border rounded-lg bg-bg text-text outline-none focus:border-primary"
            />
            <div>
              <label className="block text-sm text-muted-text mb-1">Шаблон (необязательно)</label>
              <select
                value={templateId}
                onChange={(e) => handleSelectTemplate(e.target.value)}
                className="w-full px-3 py-2 border border-border rounded-lg bg-bg text-text outline-none"
              >
                <option value="">Пустой план</option>
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>{t.title}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm text-muted-text mb-1">Ширина (м)</label>
                <input
                  type="number"
                  value={widthM}
                  onChange={(e) => setWidthM(Number(e.target.value))}
                  min={1}
                  max={200}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-bg text-text outline-none"
                />
              </div>
              <div>
                <label className="block text-sm text-muted-text mb-1">Высота (м)</label>
                <input
                  type="number"
                  value={heightM}
                  onChange={(e) => setHeightM(Number(e.target.value))}
                  min={1}
                  max={200}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-bg text-text outline-none"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <button type="submit" disabled={creating} className="px-4 py-2 bg-primary text-primary-text rounded-lg cursor-pointer border-none disabled:opacity-50">
                {creating ? 'Создание...' : 'Создать'}
              </button>
              <button type="button" onClick={() => setShowCreate(false)} className="px-4 py-2 border border-border rounded-lg text-text cursor-pointer bg-transparent">
                Отмена
              </button>
            </div>
          </form>
        </div>
      )}

      {plans.length === 0 ? (
        <div className="text-center py-12 text-muted-text">
          <p>Планов пока нет. Создайте первый план!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {plans.map((plan) => (
            <div key={plan.id} className="p-4 bg-surface rounded-xl border border-border hover:shadow-md transition-shadow">
              <Link
                to={`/app/g/${gardenId}/plan/${plan.id}`}
                className="block no-underline"
              >
                <h3 className="text-lg font-semibold text-text mb-1">{plan.title}</h3>
                <p className="text-sm text-muted-text">
                  {plan.widthM} &times; {plan.heightM} м
                </p>
              </Link>
              <div className="mt-3 pt-3 border-t border-border">
                <button
                  onClick={() => handleDeletePlan(plan.id)}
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
