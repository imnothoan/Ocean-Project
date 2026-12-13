import type { ReactNode } from 'react';
import { Frame } from './components';
import { FlowSection, useLiveData } from './live';

export function DetailPage({
  title,
  children,
  padding = 24,
}: {
  title: string;
  children: ReactNode;
  padding?: number;
}) {
  const { c } = useLiveData();
  return (
    <Frame id={c.id} width={393} height={852} background="#fff" toolbar={{ title }}>
      <FlowSection top={128} padding={padding}>
        {children}
      </FlowSection>
    </Frame>
  );
}
