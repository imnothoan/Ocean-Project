import { NoticeFeed } from '../VolunteerLists';
import { Copy, Frame, Surface } from '../components';

// Figma 1358:343 · Q - 45
export function Q45Screen() {
  return (
    <Frame toolbar={{ title: 'Notifications', backId: '1358:345' }} id="1358:343" width={393.0} height={852} background={"#ffffff"}>
      <Surface node="1358:470" box={[22, 134, 55, 32]} fill={"rgba(67,196,214,0.7)"} radius={18} stroke={[0.5,"#0186a8"]} />
      <Copy node="1358:471" box={[41, 138, 14, 23]} text={"All"} typeStyle={{"fontFamily":"AfacadFlux_700Bold","fontSize":14,"lineHeight":22.8,"color":"#ffffff","textAlign":"left"}} />
      <Surface node="1358:473" box={[90, 134, 79, 32]} fill={"#ffffff"} radius={18} stroke={[1,"rgba(115,120,125,0.3)"]} />
      <Copy node="1358:474" box={[108, 138.13, 56, 23.74]} text={"Unread"} typeStyle={{"fontFamily":"AfacadFlux_400Regular","fontSize":14,"lineHeight":22.8,"color":"#2b2b2b","textAlign":"left"}} />
      <Surface node="1358:476" box={[182, 134, 88, 32]} fill={"#ffffff"} radius={18} stroke={[1,"rgba(115,120,125,0.3)"]} />
      <Copy node="1358:477" box={[199, 138.13, 57, 23]} text={"Important"} typeStyle={{"fontFamily":"AfacadFlux_400Regular","fontSize":14,"lineHeight":22.8,"color":"#2b2b2b","textAlign":"left"}} />
      <NoticeFeed/>
    </Frame>
  );
}
