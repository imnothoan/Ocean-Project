import { ActivityHistory } from '../Learning';
import { Frame } from '../components';

// Figma 311:1412 · Frame 11 - Eco History Log
export function Frame11EcoHistoryLogScreen() {
  return (
    <Frame toolbar={{ title: 'Eco History Log', backId: '311:1482' }} id="311:1412" width={393.0} height={852} background={"#ffffff"}>
      <ActivityHistory top={130} mode="eco" />
    </Frame>
  );
}
