import { EventList } from '../EventLists';
import { Frame } from '../components';

// Figma 258:906 · My Event
export function MyEventScreen() {
  return (
    <Frame toolbar={{ title: 'My Event', backId: '258:913' }} id="258:906" width={393.0} height={852} background={"#ffffff"}>
      <EventList/>
    </Frame>
  );
}
