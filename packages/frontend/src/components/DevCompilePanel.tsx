// Phase 1-only manual verification tool. Delete this once Phase 2 wires
// the real chat/WebSocket-driven compile flow into ChatPane.
import { useState } from 'react';
import type { CompileResponse } from '../types/index.js';
import type { EmulatorControls } from '../hooks/useEmulator.js';

const TEST_ASM = `; Phase 1 verification fixture.
; BASIC stub "10 SYS 2061" launcher followed by a border-color-cycling loop.
*=$0801
        .word (+), 2020
        .null $9e, format("2061")
+       .word 0
*=$080d
        lda #$00
        sta $d020
loop    inc $d020
        jmp loop
`;

function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

interface DevCompilePanelProps {
  emulator: EmulatorControls;
}

export function DevCompilePanel({ emulator }: DevCompilePanelProps) {
  const [source, setSource] = useState(TEST_ASM);
  const [result, setResult] = useState<CompileResponse | null>(null);
  const [isCompiling, setIsCompiling] = useState(false);

  async function compileAndLoad() {
    setIsCompiling(true);
    setResult(null);
    try {
      const res = await fetch('/api/compile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source }),
      });
      const data: CompileResponse = await res.json();
      setResult(data);
      if (data.success) {
        emulator.loadPrg(base64ToBytes(data.prg), 'game.prg');
      }
    } catch (err) {
      setResult({
        success: false,
        stdout: '',
        stderr: err instanceof Error ? err.message : String(err),
        exitCode: null,
      });
    } finally {
      setIsCompiling(false);
    }
  }

  return (
    <div style={{ padding: '1rem', borderTop: '1px solid #4b3fa8' }}>
      <h3>Dev Compile Panel (Phase 1 only)</h3>
      <textarea
        value={source}
        onChange={(e) => setSource(e.target.value)}
        rows={12}
        style={{ width: '100%', fontFamily: 'inherit' }}
      />
      <div style={{ marginTop: '0.5rem' }}>
        <button onClick={compileAndLoad} disabled={isCompiling}>
          {isCompiling ? 'Compiling...' : 'Compile & Load'}
        </button>
      </div>
      {result && (
        <div style={{ marginTop: '0.5rem' }}>
          <p>success: {String(result.success)}</p>
          {result.stdout && <pre>{result.stdout}</pre>}
          {result.stderr && <pre>{result.stderr}</pre>}
        </div>
      )}
    </div>
  );
}
