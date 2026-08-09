import { DevCompilePanel } from './DevCompilePanel.js';
import type { EmulatorControls } from '../hooks/useEmulator.js';

interface ChatPaneProps {
  emulator: EmulatorControls;
}

export function ChatPane({ emulator }: ChatPaneProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ padding: '1rem' }}>
        <h2>Claude2C64</h2>
        <p>Chat UI arrives in Phase 2.</p>
      </div>
      <DevCompilePanel emulator={emulator} />
    </div>
  );
}
