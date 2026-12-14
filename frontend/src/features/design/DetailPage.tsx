import type { ReactNode } from "react";
import { Frame } from "./components";
import { FlowSection, useLiveData } from "./live";

export function DetailPage({
  title,
  children,
  padding = 24,
  bottomControls,
}: {
  title: string;
  children: ReactNode;
  padding?: number;
  bottomControls?: ReactNode;
}) {
  const { c } = useLiveData();

  return (
    <Frame
      id={c.id}
      width={393}
      height={852}
      background="#fff"
      toolbar={{ title }}
      bottomControls={bottomControls}
    >
      <FlowSection top={128} padding={padding}>
        {children}
      </FlowSection>
    </Frame>
  );
}
