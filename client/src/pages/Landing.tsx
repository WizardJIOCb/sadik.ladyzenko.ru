import { Link } from 'react-router-dom';

export function Landing() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-16 text-center">
      <h1 className="text-4xl font-bold text-text mb-4">
        Планируйте свой сад
      </h1>
      <p className="text-lg text-muted-text mb-8 max-w-2xl mx-auto">
        Создавайте планы участков, отслеживайте посадки, получайте умные советы на основе погоды.
        Всё в одном месте.
      </p>
      <div className="flex gap-4 justify-center mb-16">
        <Link
          to="/signup"
          className="px-6 py-3 bg-primary text-primary-text rounded-lg text-lg hover:opacity-90 transition-opacity no-underline"
        >
          Начать бесплатно
        </Link>
        <Link
          to="/explore"
          className="px-6 py-3 border border-border rounded-lg text-lg text-text hover:bg-surface2 transition-colors no-underline"
        >
          Посмотреть сады
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
        <FeatureCard
          title="План участка"
          description="Рисуйте грядки, теплицы, дорожки на удобной SVG-карте с масштабом в метрах."
        />
        <FeatureCard
          title="Умные советы"
          description="Получайте рекомендации по поливу, подкормке и защите на основе погоды и ваших посадок."
        />
        <FeatureCard
          title="Экспорт для Telegram"
          description="Делитесь красивыми PNG-карточками плана в соцсетях и мессенджерах."
        />
      </div>
    </div>
  );
}

function FeatureCard({ title, description }: { title: string; description: string }) {
  return (
    <div className="p-6 bg-surface rounded-xl border border-border">
      <h3 className="text-lg font-semibold text-text mb-2">{title}</h3>
      <p className="text-sm text-muted-text">{description}</p>
    </div>
  );
}
