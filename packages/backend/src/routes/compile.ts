import type { FastifyInstance } from 'fastify';
import { compileAssembly, CompilerUnavailableError } from '../services/compiler.js';
import type { CompileRequest } from '../types/index.js';

const MAX_SOURCE_CHARS = 100_000;

export async function compileRoutes(app: FastifyInstance): Promise<void> {
  app.post<{ Body: CompileRequest }>('/api/compile', async (request, reply) => {
    const { source } = request.body ?? {};

    if (!source || typeof source !== 'string') {
      return reply.code(400).send({ error: 'Missing source' });
    }
    if (source.length > MAX_SOURCE_CHARS) {
      return reply.code(400).send({ error: 'Source too long' });
    }

    try {
      const result = await compileAssembly(source);
      if (result.success) {
        return {
          success: true,
          prg: result.prg.toString('base64'),
          stdout: result.stdout,
          stderr: result.stderr,
        };
      }
      return {
        success: false,
        stdout: result.stdout,
        stderr: result.stderr,
        exitCode: result.exitCode,
      };
    } catch (err) {
      if (err instanceof CompilerUnavailableError) {
        app.log.error(err);
        return reply.code(500).send({ error: '64tass is not installed on the server' });
      }
      app.log.error(err);
      return reply.code(500).send({ error: 'Internal compile error' });
    }
  });
}
