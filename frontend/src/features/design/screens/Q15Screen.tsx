import { AdminFinance } from '../Impact';
import { Frame } from '../components';

// Figma 292:4283 · Q - 15
export function Q15Screen() {
  return (
    <Frame toolbar={{ title: 'Fund & Transparency', backId: '292:4287' }} id="292:4283" width={393.0} height={852} background={"#ffffff"}>
      <AdminFinance/>
    </Frame>
  );
}
