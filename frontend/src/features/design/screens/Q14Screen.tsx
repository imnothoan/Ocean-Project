import { AdminReportMetrics } from '../Impact';
import { Artwork, Copy, Frame, Link, Surface } from '../components';

// Figma 292:4198 · Q - 14
export function Q14Screen() {
  return (
    <Frame id="292:4198" width={393.0} height={993} background={"#ffffff"}>
      <Surface node="292:4201" box={[97, 69, 206, 43]} fill={"#a5e0f2"} radius={20} />
      <Artwork node="292:4202" box={[23, 69, 43, 43]} source={require('../../../../assets/figma/mobile/a3c75.svg')} />
      <Copy node="292:4205" box={[125, 76, 152, 27]} text={"Analytics & Reports"} typeStyle={{"fontFamily":"AfacadFlux_700Bold","fontSize":20,"lineHeight":24.0,"color":"#3f596b","textAlign":"left"}} />
      <Link node="292:4202" box={[23, 69, 43, 43]} to="722:6967" label={"Q - 37"} />
      <AdminReportMetrics />
    </Frame>
  );
}
