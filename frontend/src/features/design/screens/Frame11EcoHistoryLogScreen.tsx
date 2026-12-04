import { ActivityHistory } from '../Learning';
import { Artwork, Copy, Frame, Link, Surface } from '../components';

// Figma 311:1412 · Frame 11 - Eco History Log
export function Frame11EcoHistoryLogScreen() {
  return (
    <Frame id="311:1412" width={393.0} height={852} background={"#ffffff"}>
      <Surface node="311:1481" box={[117, 69, 160, 43]} fill={"#a5e0f2"} radius={20} />
      <Artwork node="311:1482" box={[23, 69, 43, 43]} source={require('../../../../assets/figma/mobile/9e88c.svg')} />
      <Copy node="311:1485" box={[138, 77, 118, 26]} text={"Eco History Log"} typeStyle={{"fontFamily":"AfacadFlux_600SemiBold","fontSize":20,"lineHeight":25.4,"color":"#3f596b","textAlign":"left"}} />
      <Link node="311:1482" box={[23, 69, 43, 43]} to="back" label={"Back"} />
      <ActivityHistory top={130} mode="eco" />
    </Frame>
  );
}
