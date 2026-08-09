import cors from '@fastify/cors';
import Fastify from 'fastify';
import { compileRoutes } from './routes/compile.js';
import { healthRoutes } from './routes/health.js';
import { sessionRoutes } from './routes/sessions.js';

const app = Fastify({ logger: true });

await app.register(cors, { origin: true });
await app.register(healthRoutes);
await app.register(sessionRoutes);
await app.register(compileRoutes);

const port = Number(process.env.PORT ?? 3001);

app
  .listen({ port, host: '0.0.0.0' })
  .catch((err) => {
    app.log.error(err);
    process.exit(1);
  });
