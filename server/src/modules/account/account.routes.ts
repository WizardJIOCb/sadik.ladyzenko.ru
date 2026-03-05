import type { FastifyInstance } from 'fastify';
import { eq, and, count as countFn } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { users } from '../../db/schema/users.js';
import { oauthAccounts } from '../../db/schema/oauth-accounts.js';
import { requireAuth } from '../../plugins/auth.js';
import { hashPassword } from '../../utils/password.js';
import { setPasswordSchema, type OAuthProviderType, OAUTH_PROVIDERS } from '@sadik/shared';
import { AppError, ValidationError } from '../../utils/errors.js';
import { config } from '../../config.js';
import {
  getGoogleAuthUrl,
  generateOAuthState as genGoogleState,
} from '../auth/oauth/google.strategy.js';
import { getVkAuthUrl, generateOAuthState as genVkState } from '../auth/oauth/vk.strategy.js';

export default async function accountRoutes(fastify: FastifyInstance) {
  // All routes require auth
  fastify.addHook('preHandler', requireAuth);

  // GET /api/app/account/connections
  fastify.get('/connections', async (request) => {
    const userId = request.userId!;
    const linked = await db
      .select()
      .from(oauthAccounts)
      .where(eq(oauthAccounts.userId, userId));

    const connections = OAUTH_PROVIDERS.map((provider) => {
      const found = linked.find((l) => l.provider === provider);
      return {
        provider,
        providerEmail: found?.providerEmail ?? null,
        connected: !!found,
        createdAt: found?.createdAt?.toISOString() ?? null,
      };
    });

    return { connections };
  });

  // POST /api/app/account/connections/:provider/connect
  fastify.post<{ Params: { provider: string } }>(
    '/connections/:provider/connect',
    async (request, reply) => {
      const { provider } = request.params;
      let authUrl: string;
      let state: string;

      if (provider === 'google') {
        state = genGoogleState();
        authUrl = getGoogleAuthUrl(state);
      } else if (provider === 'vkid') {
        state = genVkState();
        authUrl = getVkAuthUrl(state);
      } else {
        return reply.status(400).send({ error: 'Неизвестный провайдер' });
      }

      reply.setCookie('oauth_state', state, {
        httpOnly: true,
        secure: config.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 300,
      });

      return { redirectUrl: authUrl };
    },
  );

  // POST /api/app/account/connections/:provider/disconnect
  fastify.post<{ Params: { provider: string } }>(
    '/connections/:provider/disconnect',
    async (request, reply) => {
      const userId = request.userId!;
      const { provider } = request.params;

      // Check if user has password
      const [user] = await db
        .select({ passwordHash: users.passwordHash })
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);

      const hasPassword = !!user?.passwordHash;

      // Count remaining oauth accounts
      const allOAuth = await db
        .select()
        .from(oauthAccounts)
        .where(eq(oauthAccounts.userId, userId));

      const otherOAuth = allOAuth.filter((a) => a.provider !== provider);

      if (!hasPassword && otherOAuth.length === 0) {
        return reply.status(400).send({
          error: 'Невозможно отключить последний метод входа. Сначала установите пароль.',
        });
      }

      await db
        .delete(oauthAccounts)
        .where(
          and(eq(oauthAccounts.userId, userId), eq(oauthAccounts.provider, provider)),
        );

      return reply.status(204).send();
    },
  );

  // POST /api/app/account/password/set
  fastify.post('/password/set', async (request, reply) => {
    const userId = request.userId!;
    const body = setPasswordSchema.parse(request.body);
    const hashed = await hashPassword(body.password);

    await db.update(users).set({ passwordHash: hashed, updatedAt: new Date() }).where(eq(users.id, userId));

    return { ok: true };
  });
}
