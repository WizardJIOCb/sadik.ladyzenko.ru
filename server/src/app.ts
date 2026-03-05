import Fastify from 'fastify';
import { ZodError } from 'zod';
import corsPlugin from './plugins/cors.js';
import cookiePlugin from './plugins/cookies.js';
import rateLimitPlugin from './plugins/rate-limit.js';
import authPlugin from './plugins/auth.js';
import authRoutes from './modules/auth/auth.routes.js';
import accountRoutes from './modules/account/account.routes.js';
import settingsRoutes from './modules/settings/settings.routes.js';
import gardenRoutes from './modules/gardens/gardens.routes.js';
import planRoutes from './modules/plans/plans.routes.js';
import planObjectRoutes from './modules/plan-objects/plan-objects.routes.js';
import publicRoutes from './modules/public/public.routes.js';
import { AppError } from './utils/errors.js';

export function buildApp() {
  const fastify = Fastify({
    logger: true,
  });

  // Plugins
  fastify.register(corsPlugin);
  fastify.register(cookiePlugin);
  fastify.register(rateLimitPlugin);
  fastify.register(authPlugin);

  // Error handler
  fastify.setErrorHandler((error, request, reply) => {
    if (error instanceof ZodError) {
      return reply.status(400).send({
        error: 'Ошибка валидации',
        details: error.flatten().fieldErrors,
      });
    }
    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({ error: error.message });
    }
    request.log.error(error);
    return reply.status(500).send({ error: 'Внутренняя ошибка сервера' });
  });

  // Routes
  fastify.register(authRoutes, { prefix: '/api/auth' });
  fastify.register(accountRoutes, { prefix: '/api/app/account' });
  fastify.register(settingsRoutes, { prefix: '/api/app/settings' });
  fastify.register(gardenRoutes, { prefix: '/api/app/gardens' });
  fastify.register(planRoutes, { prefix: '/api/app' });
  fastify.register(planObjectRoutes, { prefix: '/api/app/plans' });
  fastify.register(publicRoutes, { prefix: '/api' });

  // Health check
  fastify.get('/api/health', async () => ({ status: 'ok' }));

  return fastify;
}
