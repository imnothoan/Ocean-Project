import { EventList } from '../EventLists';
import { Footer, Frame } from '../components';

// Figma 564:290 · Event Home - CTV
export function EventHomeCtvScreen() {
  return (
    <Frame toolbar={{ title: 'Organizer', backId: 'organizerBack' }} id="564:290" width={393.0} height={1005} background={"#ffffff"}>
      <EventList organizer/>
      <Footer top={754} />
    </Frame>
  );
}
