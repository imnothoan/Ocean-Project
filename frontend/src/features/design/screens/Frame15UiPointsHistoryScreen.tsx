import { ActivityHistory } from '../Learning';
import { Artwork, Copy, Frame } from '../components';

// Figma 263:2756 · 15_UI_Points_History
export function Frame15UiPointsHistoryScreen() {
  return (
    <Frame toolbar={{ title: 'Points history', backId: '263:2759' }} id="263:2756" width={393.0} height={852} background={"#ffffff"}>
      <Artwork node="263:2765" box={[20, 142, 353, 130]} source={require('../../../../assets/figma/mobile/7db64.svg')} />
      <Copy node="263:2766" box={[38, 158, 93, 16]} text={"TOTAL ECO POINTS"} typeStyle={{"fontFamily":"AfacadFlux_700Bold","fontSize":12,"lineHeight":14.4,"color":"#a5e0f2","textAlign":"left"}} />
      <Copy node="263:2767" box={[38, 174, 65, 37]} text={"2,460"} typeStyle={{"fontFamily":"AfacadFlux_700Bold","fontSize":28,"lineHeight":33.6,"color":"#ffffff","textAlign":"left"}} />
      <Copy node="263:2768" box={[104, 181, 20, 23]} text={"pts"} typeStyle={{"fontFamily":"AfacadFlux_700Bold","fontSize":17,"lineHeight":20.4,"color":"#ffffff","textAlign":"left"}} />
      <Artwork node="263:2769" box={[202, 158, 151, 26]} source={require('../../../../assets/figma/mobile/4a4c2.svg')} />
      <Copy node="263:2770" box={[208, 162, 139, 20]} text={"+320 this month"} typeStyle={{"fontFamily":"AfacadFlux_700Bold","fontSize":12,"lineHeight":14.4,"color":"#178b72","textAlign":"center"}} />
      <Artwork node="1278:239" box={[297, 197, 96, 100]} source={require('../../../../assets/figma/mobile/2d12f.svg')} />
      <Artwork node="1278:257" box={[293, 194, 82, 82]} source={require('../../../../assets/figma/mobile/1886a.svg')} />
      <Artwork node="1425:495" box={[293, 194, 82, 82]} source={require('../../../../assets/figma/mobile/1886a.svg')} />
      <ActivityHistory top={280} mode="points" />
    </Frame>
  );
}
