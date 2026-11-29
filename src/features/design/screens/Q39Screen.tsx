import { VolunteerForm } from '../VolunteerForm';
import { Artwork, Copy, Frame, Link, Surface } from '../components';

// Figma 1335:4347 · Q - 39
export function Q39Screen() {
  return (
    <Frame id="1335:4347" width={393.0} height={1018} background={"#ffffff"}>
      <Artwork node="1335:4349" box={[21, 67, 43, 43]} source={require('../../../../assets/figma/mobile/0cd2a.svg')} />
      <Surface node="1335:4353" box={[95, 66, 200, 43]} fill={"#a5e0f2"} radius={20} />
      <Copy node="1335:4354" box={[96, 75, 198, 28]} text={"Volunteer Application"} typeStyle={{"fontFamily":"AfacadFlux_700Bold","fontSize":20,"lineHeight":24.0,"color":"#3f596b","textAlign":"center"}} />
      <VolunteerForm />
      <Link node="1335:4349" box={[21, 67, 43, 43]} to="back" label="Back" />
    </Frame>
  );
}
