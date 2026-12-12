import { MapList } from '../MapList';
import { Frame } from '../components';

// Figma 403:2866 · Q - 21
export function Q21Screen() {
  return (
    <Frame toolbar={{ title: 'Map locations', backId: '403:2983' }} id="403:2866" width={393.0} height={852} background={"#ffffff"}>
      <MapList/>
    </Frame>
  );
}
