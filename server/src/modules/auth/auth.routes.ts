import type { FastifyInstance } from 'fastify';
import { signupSchema, loginSchema } from '@sadik/shared';
import * as authService from './auth.service.js';
import { setAuthCookies, clearAuthCookies } from './jwt.service.js';
import { requireAuth } from '../../plugins/auth.js';
import { config } from '../../config.js';
import { AppError } from '../../utils/errors.js';
import {
  getGoogleAuthUrl,
  exchangeGoogleCode,
  getGoogleUserInfo,
  generateOAuthState as generateGoogleState,
} from './oauth/google.strategy.js';
import {
  getVkAuthUrl,
  exchangeVkCode,
  getVkUserProfile,
  generateOAuthState as generateVkState,
} from './oauth/vk.strategy.js';

export default async function authRoutes(fastify: FastifyInstance) {
  // POST /api/auth/signup
  fastify.post(
    '/signup',
    {
      config: { rateLimit: { max: 5, timeWindow: '15 minutes' } },
    },
    async (request, reply) => {
      const body = signupSchema.parse(request.body);
      const result = await authService.signup(body.email, body.password, body.name);
      setAuthCookies(reply, result.accessToken, result.refreshToken);
      return reply.status(201).send({ user: result.user });
    },
  );

  // POST /api/auth/login
  fastify.post(
    '/login',
    {
      config: { rateLimit: { max: 10, timeWindow: '15 minutes' } },
    },
    async (request, reply) => {
      const body = loginSchema.parse(request.body);
      const result = await authService.login(body.email, body.password);
      setAuthCookies(reply, result.accessToken, result.refreshToken);
      return { user: result.user };
    },
  );

  // POST /api/auth/logout
  fastify.post('/logout', async (request, reply) => {
    const refreshToken = request.cookies.refresh_token;
    await authService.logout(refreshToken);
    clearAuthCookies(reply);
    return reply.status(204).send();
  });

  // POST /api/auth/refresh
  fastify.post(
    '/refresh',
    {
      config: { rateLimit: { max: 10, timeWindow: '1 minute' } },
    },
    async (request, reply) => {
      const refreshToken = request.cookies.refresh_token;
      if (!refreshToken) {
        return reply.status(401).send({ error: 'Refresh token отсутствует' });
      }
      const result = await authService.refreshSession(refreshToken);
      setAuthCookies(reply, result.accessToken, result.refreshToken);
      return { user: result.user };
    },
  );

  // GET /api/auth/me
  fastify.get('/me', { preHandler: [requireAuth] }, async (request) => {
    const user = await authService.getMe(request.userId!);
    return { user };
  });

  // GET /api/auth/oauth/:provider/start
  fastify.get<{ Params: { provider: string } }>(
    '/oauth/:provider/start',
    async (request, reply) => {
      const { provider } = request.params;
      let authUrl: string;
      let state: string;

      if (provider === 'google') {
        state = generateGoogleState();
        authUrl = getGoogleAuthUrl(state);
      } else if (provider === 'vkid') {
        state = generateVkState();
        authUrl = getVkAuthUrl(state);
      } else {
        return reply.status(400).send({ error: 'Неизвестный провайдер' });
      }

      reply.setCookie('oauth_state', state, {
        httpOnly: true,
        secure: config.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 300, // 5 min
      });

      return reply.redirect(authUrl);
    },
  );

  // GET /api/auth/oauth/:provider/callback
  fastify.get<{ Params: { provider: string }; Querystring: { code?: string; state?: string } }>(
    '/oauth/:provider/callback',
    {
      config: { rateLimit: { max: 10, timeWindow: '15 minutes' } },
    },
    async (request, reply) => {
      const { provider } = request.params;
      const { code, state } = request.query;
      const storedState = request.cookies.oauth_state;

      reply.clearCookie('oauth_state', { path: '/' });

      if (!code || !state || state !== storedState) {
        return reply.redirect(`${config.CLIENT_URL}/login?error=oauth_failed`);
      }

      try {
        let result;

        if (provider === 'google') {
          const tokenData = await exchangeGoogleCode(code);
          const profile = await getGoogleUserInfo(tokenData.access_token);
          result = await authService.findOrCreateOAuthUser(
            'google',
            profile.sub,
            profile.email,
            profile.name,
            profile.picture || null,
          );
        } else if (provider === 'vkid') {
          const tokenData = await exchangeVkCode(code);
          const profile = await getVkUserProfile(tokenData.access_token, tokenData.user_id);
          result = await authService.findOrCreateOAuthUser(
            'vkid',
            String(tokenData.user_id),
            tokenData.email || null,
            `${profile.first_name} ${profile.last_name}`,
            profile.photo_200 || null,
          );
        } else {
          return reply.redirect(`${config.CLIENT_URL}/login?error=unknown_provider`);
        }

        setAuthCookies(reply, result.accessToken, result.refreshToken);
        return reply.redirect(`${config.CLIENT_URL}/app`);
      } catch {
        return reply.redirect(`${config.CLIENT_URL}/login?error=oauth_failed`);
      }
    },
  );
}
