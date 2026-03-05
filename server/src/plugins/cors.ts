import fp from 'fastify-plugin';
import cors from '@fastify/cors';
import { config } from '../config.js';

export default fp(async (fastify) => {
  await fastify.register(cors, {
    origin: config.CLIENT_URL,
    credentials: true,
  });
});
