import { Pressable, StyleSheet, Text, View } from 'react-native';
import { tr } from '../../../i18n/messages';
import { AreaMap } from '../Impact';
import { FlowSection, useLiveData } from '../live';
import { RecentEventRecaps } from '../RecentEventRecaps';
import { Artwork, Copy, Frame, Link, Surface } from '../components';

const mapLinks = [
  ['networkMapLink', 'Open activity map', '311:1093'],
  ['networkTrends', 'Trends', '311:716'],
  ['311:556', 'Coastlines', '311:579'],
] as const;

// Figma 311:488 · Frame 2 - Community Dashboard
export function Frame2CommunityDashboardScreen() {
  const { c } = useLiveData();
  return (
    <Frame id="311:488" width={393.0} height={865.62} background={"#ffffff"}>
      <Surface node="311:4345" box={[264, 168, 109, 101]} fill={"#edfbff"} radius={10} stroke={[1,"#c9d5de"]} />
      <Copy node="311:4347" box={[294, 238, 50, 16]} text={"Volunteers"} typeStyle={{"fontFamily":"AfacadFlux_400Regular","fontSize":12,"lineHeight":14.4,"color":"#3f596b","textAlign":"center"}} />
      <Copy node="311:4348" box={[298, 213, 42, 20]} text={"12,500"} typeStyle={{"fontFamily":"AfacadFlux_400Regular","fontSize":15,"lineHeight":18.0,"color":"#091727","textAlign":"center"}} />
      <Artwork node="311:4369" box={[306, 184, 24, 24]} source={require('../../../../assets/figma/mobile/2149b.svg')} />
      <Surface node="311:4350" box={[23, 168.42, 109.63, 100.58]} fill={"#edfbff"} radius={10} stroke={[1,"#c9d5de"]} />
      <Artwork node="311:4351" box={[61.22, 179.49, 32.18, 32.18]} source={require('../../../../assets/figma/mobile/ceb61.svg')} />
      <Copy node="311:4352" box={[52.17, 241.84, 55.32, 16.09]} text={"Total Waste"} typeStyle={{"fontFamily":"AfacadFlux_400Regular","fontSize":12,"lineHeight":14.4,"color":"#3f596b","textAlign":"center"}} />
      <Copy node="311:4353" box={[47.14, 216.7, 64.37, 20.12]} text={"1,450 Tons"} typeStyle={{"fontFamily":"AfacadFlux_400Regular","fontSize":15,"lineHeight":18.0,"color":"#091727","textAlign":"center"}} />
      <Surface node="311:4355" box={[143.67, 168, 109, 101]} fill={"#edfbff"} radius={10} stroke={[1,"#c9d5de"]} />
      <Artwork node="311:4363" box={[182.67, 180, 32, 32]} source={require('../../../../assets/figma/mobile/ed756.svg')} />
      <Copy node="311:4357" box={[183.67, 242, 30, 16]} text={"Events"} typeStyle={{"fontFamily":"AfacadFlux_400Regular","fontSize":12,"lineHeight":14.4,"color":"#3f596b","textAlign":"center"}} />
      <Copy node="311:4358" box={[186.67, 217, 24, 20]} text={"320"} typeStyle={{"fontFamily":"AfacadFlux_400Regular","fontSize":15,"lineHeight":18.0,"color":"#091727","textAlign":"center"}} />
      <Copy node="311:4488" box={[23, 141, 336, 17]} text={"Connecting & taking action for our oceans"} typeStyle={{"fontFamily":"AfacadFlux_400Regular","fontSize":20,"lineHeight":17,"color":"#062840","textAlign":"left"}} />
      <Surface node="1593:2083" box={[106, 69, 182, 43]} fill={"#a5e0f2"} radius={20} />
      <Artwork node="1593:2084" box={[23, 69, 43, 43]} source={require('../../../../assets/figma/mobile/3496f.svg')} />
      <Copy node="1593:2087" box={[123, 77, 149, 26]} text={"Network Overview"} typeStyle={{"fontFamily":"AfacadFlux_600SemiBold","fontSize":20,"lineHeight":25.4,"color":"#3f596b","textAlign":"left"}} />
      <Link node="1593:2084" box={[23, 69, 43, 43]} to="666:3592" label={"10_UI_My_Profile_Eco_Impact"} />
      <FlowSection top={269} padding={23}>
        <View style={s.mapLinks}>
          {mapLinks.map(([node, label, target]) => (
            <Pressable
              key={node}
              testID={node}
              accessibilityRole="button"
              onPress={() => c.go(target)}
              style={s.link}
            >
              <Text style={s.linkText}>{tr(label)}</Text>
            </Pressable>
          ))}
        </View>
        <View testID="311:4374" style={s.map}>
          <AreaMap />
        </View>
        <Text testID="311:501" accessibilityRole="header" style={s.heading}>{tr('Latest activities')}</Text>
        <RecentEventRecaps />
      </FlowSection>
    </Frame>
  );
}

const s = StyleSheet.create({
  mapLinks: { flexDirection: 'row', gap: 6 },
  link: {
    flex: 1, minHeight: 44, paddingHorizontal: 4, paddingVertical: 7,
    alignItems: 'center', justifyContent: 'center', borderRadius: 13,
    backgroundColor: '#edf8fb', borderWidth: 1, borderColor: '#7296a0',
  },
  linkText: { color: '#124e60', textAlign: 'center', fontFamily: 'AfacadFlux_600SemiBold', fontSize: 15, lineHeight: 20 },
  map: { width: '100%', aspectRatio: 350 / 345, borderRadius: 10, overflow: 'hidden' },
  heading: { marginTop: 8, color: '#091727', fontFamily: 'AfacadFlux_700Bold', fontSize: 20, lineHeight: 24 },
});
