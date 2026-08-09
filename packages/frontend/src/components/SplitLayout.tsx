import type { ReactNode } from 'react';
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels';

interface SplitLayoutProps {
  left: ReactNode;
  right: ReactNode;
}

export function SplitLayout({ left, right }: SplitLayoutProps) {
  return (
    <PanelGroup direction="horizontal" style={{ height: '100vh' }}>
      <Panel defaultSize={40} minSize={20}>
        {left}
      </Panel>
      <PanelResizeHandle
        style={{ width: 6, background: '#4b3fa8', cursor: 'col-resize' }}
      />
      <Panel defaultSize={60} minSize={30}>
        {right}
      </Panel>
    </PanelGroup>
  );
}
