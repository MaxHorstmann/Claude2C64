import { useCallback, useRef } from 'react';

export interface EmulatorControls {
  iframeRef: React.RefObject<HTMLIFrameElement>;
  loadPrg: (bytes: Uint8Array, fileName: string) => void;
}

export function useEmulator(): EmulatorControls {
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const loadPrg = useCallback((bytes: Uint8Array, fileName: string) => {
    iframeRef.current?.contentWindow?.postMessage(
      { cmd: 'load', file_name: fileName, file: bytes },
      '*',
    );
  }, []);

  return { iframeRef, loadPrg };
}
