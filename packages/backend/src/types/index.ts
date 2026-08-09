export interface Session {
  id: string;
  conversationHistory: unknown[];
  currentSource: string;
  lastPrg: Buffer | null;
  createdAt: number;
  lastActivity: number;
}

export interface CompileRequest {
  source: string;
  sessionId?: string;
}

export type CompileResponse =
  | { success: true; prg: string; stdout: string; stderr: string }
  | { success: false; stdout: string; stderr: string; exitCode: number | null };
