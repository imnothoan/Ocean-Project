import { WasteComposition } from '../ImpactCharts';
import { Frame } from '../components';

// Figma 311:771 · Frame 5 - Waste Composition
export function Frame5WasteCompositionScreen() {
  return (
    <Frame toolbar={{ title: 'Waste Composition', backId: '311:845' }} id="311:771" width={393.0} height={852} background={"#ffffff"}>
      <WasteComposition/>
    </Frame>
  );
}
