import fp from 'fastify-plugin';
import type { FastifyRequest, FastifyReply } from 'fastify';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';

declare module 'fastify' {
  interface FastifyRequest {
    userId?: string;
  }
}

export async function requireAuth(request: FastifyRequest, reply: FastifyReply) {
  const token = request.cookies.access_token;
  if (!token) {
    return reply.status(401).send({ error: 'Не авторизован' });
  }
  try {
    const payload = jwt.verify(token, config.JWT_ACCESS_SECRET) as { sub: string };
    request.userId = payload.sub;
  } catch {
    return reply.status(401).send({ error: 'Токен недействителен' });
  }
}

export default fp(async (fastify) => {
  fastify.decorateRequest('userId', undefined);
});
