import Svg, { Ellipse } from 'react-native-svg';
import { Artwork, Frame } from '../components';

// Figma 949:246 · animated logo - 1
export function AnimatedLogo1Screen() {
  return (
    <Frame id="949:246" width={393.0} height={852} background={"#a5e0f2"}>
      <Artwork node="949:251" box={[60, 437, 283, 80]} content={<Svg width="100%" height="100%" viewBox="0 0 283 80" preserveAspectRatio="none"><Ellipse cx={141.5} cy={40} rx={141.5} ry={40} fill="#43C4D6" /></Svg>} />
    </Frame>
  );
}
