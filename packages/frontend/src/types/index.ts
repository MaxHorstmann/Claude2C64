export type CompileResponse =
  | { success: true; prg: string; stdout: string; stderr: string }
  | { success: false; stdout: string; stderr: string; exitCode: number | null };
