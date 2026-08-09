import { SplitLayout } from './components/SplitLayout.js';
import { ChatPane } from './components/ChatPane.js';
import { EmulatorPane } from './components/EmulatorPane.js';
import { useEmulator } from './hooks/useEmulator.js';

export function App() {
  const emulator = useEmulator();

  return (
    <SplitLayout
      left={<ChatPane emulator={emulator} />}
      right={<EmulatorPane iframeRef={emulator.iframeRef} />}
    />
  );
}
