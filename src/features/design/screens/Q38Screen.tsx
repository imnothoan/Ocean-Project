import { VolunteerRequirements } from '../VolunteerRequirements';
import { Artwork, Copy, Frame, Link, Surface } from '../components';

// Figma 1335:4001 · Q - 38
export function Q38Screen() {
  return (
    <Frame id="1335:4001" width={393.0} height={971} background={"#ffffff"}>
      <Artwork node="1335:4003" box={[21, 67, 43, 43]} source={require('../../../../assets/figma/mobile/18be0.svg')} />
      <Surface node="1335:4007" box={[95, 66, 200, 43]} fill={"#a5e0f2"} radius={20} />
      <Copy node="1335:4008" box={[96, 75, 198, 28]} text={"Become a Volunteer"} typeStyle={{"fontFamily":"AfacadFlux_700Bold","fontSize":20,"lineHeight":24.0,"color":"#3f596b","textAlign":"center"}} />
      <Artwork node="1335:4012" box={[21, 120, 351, 221]} source={require('../../../../assets/figma/mobile/37b9e.svg')} />
      <VolunteerRequirements />
      <Artwork node="1335:4073" box={[17, 120, 359, 268]} source={require('../../../../assets/figma/mobile/f645a.svg')} />
      <Surface node="1335:4081" box={[43, 157, 228, 32]} fill={"rgba(255,255,255,0.76)"} radius={12} stroke={[1,"rgba(255,255,255,0.73)"]} shadow={[4,4,4,0,"rgba(255,255,255,0.25)"]} />
      <Copy node="1335:4082" box={[43, 202, 250, 56]} text={"Lead cleanups.\r\nProtect the coast."} typeStyle={{"fontFamily":"AfacadFlux_700Bold","fontSize":24,"lineHeight":25,"color":"#ffffff","textAlign":"left"}} />
      <Copy node="1335:4083" box={[43, 262, 293, 42]} text={"Verify reports, organize local events and help your community protect the ocean."} typeStyle={{"fontFamily":"AfacadFlux_400Regular","fontSize":15,"lineHeight":16,"color":"#ffffff","textAlign":"left"}} />
      <Copy node="1335:4084" box={[78, 163, 188, 20]} text={"Your community needs you"} typeStyle={{"fontFamily":"AfacadFlux_400Regular","fontSize":14,"lineHeight":16.8,"color":"#393939","textAlign":"left"}} />
      <Artwork node="1335:4085" box={[55, 165, 14, 16]} source={require('../../../../assets/figma/mobile/be6df.svg')} />
      <Link node="1335:4003" box={[21, 67, 43, 43]} to="back" label="Back" />
    </Frame>
  );
}
