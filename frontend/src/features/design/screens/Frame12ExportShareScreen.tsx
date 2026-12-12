import { ImpactExport } from '../ImpactExport';
import { Frame } from '../components';

// Figma 311:1506 · Frame 12 - Export & Share
export function Frame12ExportShareScreen() {
  return (
    <Frame toolbar={{ title: 'Export & Share', backId: '311:1574' }} id="311:1506" width={393.0} height={852} background={"#ffffff"}>
      <ImpactExport/>
    </Frame>
  );
}
