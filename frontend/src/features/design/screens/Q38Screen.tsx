import { VolunteerRequirements } from '../VolunteerRequirements';
import { Frame } from '../components';

// Figma 1335:4001 · Q - 38
export function Q38Screen() {
  return (
    <Frame toolbar={{ title: 'Become a Volunteer', backId: '1335:4003' }} id="1335:4001" width={393.0} height={971} background={"#ffffff"}>
      <VolunteerRequirements />
    </Frame>
  );
}
