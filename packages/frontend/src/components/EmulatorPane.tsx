interface EmulatorPaneProps {
  iframeRef: React.RefObject<HTMLIFrameElement>;
}

const EMULATOR_CONFIG = { openROMS: true };
const EMULATOR_URL = `https://vc64web.github.io/#${encodeURIComponent(
  JSON.stringify(EMULATOR_CONFIG),
)}`;

export function EmulatorPane({ iframeRef }: EmulatorPaneProps) {
  return (
    <iframe
      ref={iframeRef}
      src={EMULATOR_URL}
      title="C64 Emulator"
      style={{ width: '100%', height: '100%', border: 'none' }}
      allow="autoplay"
    />
  );
}
