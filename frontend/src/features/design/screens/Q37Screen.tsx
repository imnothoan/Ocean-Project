import { ScreenHeader } from '../ScreenHeader';
import Svg, { Path } from 'react-native-svg';
import { Artwork, Copy, Frame, Link, Surface } from '../components';

// A right-pointing chevron drawn upright. The exported cbbe6.svg is a downward "V"
// whose Figma rotation was lost, so it rendered as a squashed V on Android.
export const chevron = (
  <Svg width="100%" height="100%" viewBox="0 0 16 16">
    <Path d="M6 3l5 5-5 5" stroke="rgba(0,0,0,0.6)" strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

// Same outline as the header Bell (ScreenHeader.tsx), drawn at 100% so it scales with the frame.
const bell = (
  <Svg width="100%" height="100%" viewBox="0 0 24 24" fill="none" stroke="#164b60" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M18.4 9.5a6.4 6.4 0 0 0-12.8 0c0 4.2-2.2 5.1-2.2 6.7 0 .8.7 1.3 1.6 1.3h14c.9 0 1.6-.5 1.6-1.3 0-1.6-2.2-2.5-2.2-6.7ZM10 20.3a2.7 2.7 0 0 0 4 0" />
  </Svg>
);

// Figma 722:6967 · Q - 37
// Changes from the frame: Overview drops "Analytics & Reports" (292:4198 stays
// reachable from the Overview screen), and the System group's "Application
// history" row is gone: the Approved/Rejected tabs on Q - 34 (605:523) replace it.
// People keeps Applications, Volunteers and Users (opens admin-users), plus a "Send announcement"
// row (not in Figma; opens admin-announcement), in its 288px card.
export function Q37Screen() {
  return (
    <Frame header={<ScreenHeader title="Admin dashboard" />} id="722:6967" width={393.0} height={852} background={"#ffffff"}>
      <Surface node="722:7102" box={[0, 194, 393, 658]} fill={"#f2f4f5"} radius={16} />
      <Surface node="722:7079" box={[0, 59, 393, 175]} fill={"#40c1d4"} shadow={[0,4,4,0,"rgba(0,0,0,0.25)"]} />
      <Copy node="722:7083" box={[118, 82, 213, 32]} text={""} typeStyle={{"fontFamily":"AfacadFlux_700Bold","fontSize":24,"lineHeight":28.8,"color":"#ffffff","textAlign":"left"}} />
      <Copy node="722:7085" box={[118, 116, 179, 21]} text={""} typeStyle={{"fontFamily":"AfacadFlux_400Regular","fontSize":16,"lineHeight":19.2,"color":"#ffffff","textAlign":"left"}} />
      <Artwork node="722:7091" box={[13, 69, 83.89, 83.89]} source={require('../../../../assets/figma/mobile/30f85.svg')} />
      <Artwork node="722:7093" box={[21.55, 77.55, 66.02, 66.02]} source={require('../../../../assets/figma/mobile/52ea5.svg')} />
      <Artwork node="722:7094" box={[23.83, 79.83, 61.47, 61.47]} radius={30.735} fit="cover" source={require('../../../../assets/figma/mobile/fa1d5.png')} />

      {/* Overview */}
      <Copy node="727:412" box={[21, 173, 190, 23]} text={"Overview"} typeStyle={{"fontFamily":"AfacadFlux_700Bold","fontSize":19,"lineHeight":22.8,"color":"#ffffff","textAlign":"left"}} />
      <Surface node="727:414" box={[22, 206, 351, 148]} fill={"#ffffff"} radius={16} />
      <Copy node="727:417" box={[105, 234, 65, 23]} text={"Overview"} typeStyle={{"fontFamily":"AfacadFlux_700Bold","fontSize":17,"lineHeight":22.8,"color":"#000000","textAlign":"left"}} />
      <Surface node="727:418" box={[40, 223, 44, 44]} fill={"#e3f6f9"} radius={8} />
      <Artwork node="727:419" box={[333, 237, 16, 16]} content={chevron} />
      <Artwork node="735:865" box={[53, 236, 18, 18]} source={require('../../../../assets/figma/mobile/444a6.svg')} />
      <Copy node="727:426" box={[105, 304, 139, 23]} text={"Fund & Transparency"} typeStyle={{"fontFamily":"AfacadFlux_700Bold","fontSize":17,"lineHeight":22.8,"color":"#000000","textAlign":"left"}} />
      <Surface node="727:427" box={[40, 293, 44, 44]} fill={"#fff3da"} radius={8} />
      <Artwork node="727:428" box={[333, 307, 16, 16]} content={chevron} />
      <Artwork node="737:869" box={[53, 306, 18, 18]} source={require('../../../../assets/figma/mobile/10d74.svg')} />

      {/* Moderation */}
      <Copy node="727:448" box={[21, 380, 87, 23]} text={"Moderation"} typeStyle={{"fontFamily":"AfacadFlux_700Bold","fontSize":19,"lineHeight":22.8,"color":"#000000","textAlign":"left"}} />
      <Surface node="727:432" box={[23, 414, 351, 74]} fill={"#ffffff"} radius={16} />
      <Copy node="727:435" box={[106, 442, 126, 23]} text={"Report Moderation"} typeStyle={{"fontFamily":"AfacadFlux_700Bold","fontSize":17,"lineHeight":22.8,"color":"#000000","textAlign":"left"}} />
      <Surface node="727:436" box={[41, 431, 44, 44]} fill={"#e4f5f1"} radius={8} />
      <Artwork node="737:875" box={[56, 445, 14, 18]} source={require('../../../../assets/figma/mobile/ac38f.svg')} />
      <Artwork node="727:437" box={[334, 437, 16, 16]} content={chevron} />

      {/* People: pending applications, volunteers, users */}
      <Copy node="727:469" box={[23, 508, 51, 23]} text={"People"} typeStyle={{"fontFamily":"AfacadFlux_700Bold","fontSize":19,"lineHeight":22.8,"color":"#000000","textAlign":"left"}} />
      <Surface node="727:453" box={[23, 542, 351, 288]} fill={"#ffffff"} radius={16} />
      <Copy node="727:456" box={[106, 570, 83, 23]} text={"Applications"} typeStyle={{"fontFamily":"AfacadFlux_700Bold","fontSize":17,"lineHeight":22.8,"color":"#000000","textAlign":"left"}} />
      <Surface node="727:457" box={[41, 559, 44, 44]} fill={"#e3f6f9"} radius={8} />
      <Artwork node="737:881" box={[56, 572, 14, 18]} source={require('../../../../assets/figma/mobile/c8e03.svg')} />
      <Artwork node="727:458" box={[334, 573, 16, 16]} content={chevron} />
      <Copy node="727:460" box={[106, 640, 70, 23]} text={"Volunteers"} typeStyle={{"fontFamily":"AfacadFlux_700Bold","fontSize":17,"lineHeight":22.8,"color":"#000000","textAlign":"left"}} />
      <Surface node="727:461" box={[41, 629, 44, 44]} fill={"#e3f6f9"} radius={8} />
      <Artwork node="737:883" box={[54, 644, 18, 14]} source={require('../../../../assets/figma/mobile/621a2.svg')} />
      <Artwork node="727:462" box={[334, 643, 16, 16]} content={chevron} />
      <Copy node="727:465" box={[106, 710, 36, 23]} text={"Users"} typeStyle={{"fontFamily":"AfacadFlux_700Bold","fontSize":17,"lineHeight":22.8,"color":"#000000","textAlign":"left"}} />
      <Surface node="727:466" box={[41, 699, 44, 44]} fill={"#e8edf0"} radius={8} />
      <Artwork node="737:885" box={[54, 712, 18, 18]} source={require('../../../../assets/figma/mobile/f7f48.svg')} />
      <Artwork node="727:467" box={[334, 713, 16, 16]} content={chevron} />
      <Copy node="q37-announcement-title" box={[106, 780, 140, 23]} text={"Send announcement"} typeStyle={{"fontFamily":"AfacadFlux_700Bold","fontSize":17,"lineHeight":22.8,"color":"#000000","textAlign":"left"}} />
      <Surface node="q37-announcement-tile" box={[41, 769, 44, 44]} fill={"#e3f6f9"} radius={8} />
      <Artwork node="q37-announcement-icon" box={[54, 782, 18, 18]} content={bell} />
      <Artwork node="q37-announcement-chevron" box={[334, 783, 16, 16]} content={chevron} />

      <Link node="727:416" box={[40, 223, 305, 44]} to="692:477" label="Overview" />
      <Link node="727:425" box={[40, 293, 305, 44]} to="292:4283" label="Fund and transparency" />
      <Link node="727:434" box={[41, 431, 305, 44]} to="292:4022" label="Report moderation" />
      <Link node="727:455" box={[41, 559, 305, 44]} to="605:523" label="Pending applications" />
      <Link node="727:460" box={[41, 629, 305, 44]} to="605:523" label="Approved volunteers" />
      <Link node="727:465" box={[41, 699, 305, 44]} to="admin-users" label="Users" />
      <Link node="q37-announcement" box={[41, 769, 305, 44]} to="admin-announcement" label="Send announcement" />
    </Frame>
  );
}
