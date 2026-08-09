import type { FastifyInstance } from 'fastify';
import { checkTassAvailable } from '../services/compiler.js';

let cachedTassAvailable: boolean | undefined;

export async function healthRoutes(app: FastifyInstance): Promise<void> {
  app.get('/api/health', async () => {
    if (cachedTassAvailable === undefined) {
      cachedTassAvailable = await checkTassAvailable();
    }
    return { status: 'ok', tassAvailable: cachedTassAvailable };
  });
}
