import { AdminOverview } from '../Impact';
import { Frame, Surface } from '../components';

// Figma 692:477 · Q - 36
export function Q36Screen() {
  return (
    <Frame toolbar={{ title: 'Overview', backId: '737:1129' }} id="692:477" width={393.0} height={1795} background={"#ffffff"}>
      <Surface node="737:943" box={[21, 64, 348, 1731]} fill={"#ffffff"} />
      <AdminOverview/>
    </Frame>
  );
}
