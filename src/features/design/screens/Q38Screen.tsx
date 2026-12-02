import { VolunteerRequirements } from '../VolunteerRequirements';
import { Artwork, Copy, Frame, Link, Surface } from '../components';

// Figma 1335:4001 · Q - 38
export function Q38Screen() {
  return (
    <Frame id="1335:4001" width={393.0} height={971} background={"#ffffff"}>
      <Artwork node="1335:4003" box={[21, 67, 43, 43]} source={require('../../../../assets/figma/mobile/18be0.svg')} />
      <Surface node="1335:4007" box={[95, 66, 200, 43]} fill={"#a5e0f2"} radius={20} />
      <Copy node="1335:4008" box={[96, 75, 198, 28]} text={"Become a Volunteer"} typeStyle={{"fontFamily":"AfacadFlux_700Bold","fontSize":20,"lineHeight":24.0,"color":"#3f596b","textAlign":"center"}} />
      <VolunteerRequirements />
      <Link node="1335:4003" box={[21, 67, 43, 43]} to="back" label="Back" />
    </Frame>
  );
}
