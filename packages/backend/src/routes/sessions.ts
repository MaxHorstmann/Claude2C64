import type { FastifyInstance } from 'fastify';
import { createSession, getSession } from '../services/sessionStore.js';

export async function sessionRoutes(app: FastifyInstance): Promise<void> {
  app.post('/api/sessions', async () => {
    const session = createSession();
    return { id: session.id };
  });

  app.get<{ Params: { id: string } }>('/api/sessions/:id', async (request, reply) => {
    const session = getSession(request.params.id);
    if (!session) {
      return reply.code(404).send({ error: 'Session not found' });
    }
    return session;
  });
}
