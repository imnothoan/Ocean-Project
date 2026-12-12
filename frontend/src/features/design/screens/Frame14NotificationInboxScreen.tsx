import { ReportInbox } from '../ReportLists';
import { Copy, Frame, Surface } from '../components';

// Figma 230:2075 · 14. Notification Inbox
export function Frame14NotificationInboxScreen() {
  return (
    <Frame toolbar={{ title: 'Notification', backId: '891:472' }} id="230:2075" width={393.0} height={852} background={"#ffffff"}>
      <Copy node="255:961" box={[24, 145, 181, 36]} text={"Stay up to date"} typeStyle={{"fontFamily":"AfacadFlux_700Bold","fontSize":23,"lineHeight":28.75,"color":"#091727","textAlign":"left"}} />
      <Copy node="255:962" box={[24, 181, 345, 35]} text={"Your reports and nearby environmental alerts."} typeStyle={{"fontFamily":"AfacadFlux_400Regular","fontSize":14,"lineHeight":17.5,"color":"#3f596b","textAlign":"left"}} />
      <Surface node="255:963" box={[24, 218, 83, 31]} fill={"#43c4d6"} radius={16} />
      <Copy node="255:964" box={[28, 224, 75, 22]} text={"All"} typeStyle={{"fontFamily":"AfacadFlux_600SemiBold","fontSize":13,"lineHeight":16.25,"color":"#ffffff","textAlign":"center"}} />
      <Surface node="255:965" box={[118, 218, 112, 31]} fill={"#ffffff"} radius={16} stroke={[1,"#d8e5ec"]} />
      <Copy node="255:966" box={[122, 224, 104, 22]} text={"Unread"} typeStyle={{"fontFamily":"AfacadFlux_600SemiBold","fontSize":13,"lineHeight":16.25,"color":"#3f596b","textAlign":"center"}} />
      <Surface node="255:967" box={[239, 218, 130, 31]} fill={"#ffffff"} radius={16} stroke={[1,"#d8e5ec"]} />
      <Copy node="255:968" box={[243, 224, 122, 22]} text={"Alerts"} typeStyle={{"fontFamily":"AfacadFlux_600SemiBold","fontSize":13,"lineHeight":16.25,"color":"#3f596b","textAlign":"center"}} />
      <ReportInbox/>
    </Frame>
  );
}
