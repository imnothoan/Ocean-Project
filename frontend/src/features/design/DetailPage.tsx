import type { ReactNode } from 'react';
import { Frame } from './components';
import { FlowSection, useLiveData } from './live';

export function DetailPage({ title, children }: { title: string; children: ReactNode }) {
  const { c } = useLiveData();
  return (
    <Frame id={c.id} width={393} height={852} background="#fff" toolbar={{ title }}>
      <FlowSection top={128} padding={24}>
        {children}
      </FlowSection>
    </Frame>
  );
}
