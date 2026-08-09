import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export interface CompileSuccess {
  success: true;
  prg: Buffer;
  stdout: string;
  stderr: string;
}

export interface CompileFailure {
  success: false;
  stdout: string;
  stderr: string;
  exitCode: number | null;
}

export class CompilerUnavailableError extends Error {}

const COMPILE_TIMEOUT_MS = 10_000;

export async function compileAssembly(source: string): Promise<CompileSuccess | CompileFailure> {
  const dir = await mkdtemp(join(tmpdir(), 'claude2c64-compile-'));
  const asmPath = join(dir, 'game.asm');
  const prgPath = join(dir, 'game.prg');

  try {
    await writeFile(asmPath, source, 'utf8');

    const { exitCode, stdout, stderr } = await runTass(dir);

    if (exitCode !== 0) {
      return { success: false, stdout, stderr, exitCode };
    }

    const prg = await readFile(prgPath);
    return { success: true, prg, stdout, stderr };
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

export async function checkTassAvailable(): Promise<boolean> {
  try {
    await runTass(process.cwd(), ['--version']);
    return true;
  } catch {
    return false;
  }
}

function runTass(
  cwd: string,
  args: string[] = ['--cbm-prg', '-o', 'game.prg', 'game.asm'],
): Promise<{ exitCode: number | null; stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn('64tass', args, { cwd, timeout: COMPILE_TIMEOUT_MS });

    let stdout = '';
    let stderr = '';

    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString();
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });

    child.on('error', (err: NodeJS.ErrnoException) => {
      if (err.code === 'ENOENT') {
        reject(new CompilerUnavailableError('64tass binary not found on PATH'));
      } else {
        reject(err);
      }
    });

    child.on('close', (exitCode) => {
      resolve({ exitCode, stdout, stderr });
    });
  });
}
