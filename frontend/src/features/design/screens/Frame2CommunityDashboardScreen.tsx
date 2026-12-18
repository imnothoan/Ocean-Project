import { Pressable, StyleSheet, Text, View } from 'react-native';
import { tr } from '../../../i18n/messages';
import { AreaMap } from '../Impact';
import { FlowSection, useLiveData } from '../live';
import { RecentEventRecaps } from '../RecentEventRecaps';
import { Artwork, Copy, Frame, Surface } from '../components';

const mapLinks = [
  ['networkTrends', 'Trends', '311:716'],
  ['311:556', 'Coastlines', '311:579'],
] as const;
const value = { fontFamily: 'AfacadFlux_700Bold', fontSize: 18, lineHeight: 22, color: '#102435', textAlign: 'center' } as const;
const label = { fontFamily: 'AfacadFlux_400Regular', fontSize: 13, lineHeight: 16, color: '#3f596b', textAlign: 'center' } as const;

// Figma 311:488 · Frame 2 - Community Dashboard
export function Frame2CommunityDashboardScreen() {
  const { c } = useLiveData();
  return (
    <Frame toolbar={{ title: 'Network Overview', backId: '1593:2084' }} id="311:488" width={393.0} height={865.62} background={"#ffffff"}>
      {/* Three equal metric tiles: icon, value, label, all centred on the tile. */}
      <Surface node="311:4350" box={[23, 168, 109, 96]} fill={"#edfbff"} radius={12} stroke={[1,"#c9d5de"]} />
      <Artwork node="311:4351" box={[63.5, 180, 28, 28]} source={require('../../../../assets/figma/mobile/ceb61.svg')} />
      <Copy node="311:4353" box={[27, 214, 101, 22]} text={"1,450 Tons"} typeStyle={value} />
      <Copy node="311:4352" box={[27, 239, 101, 16]} text={"Total Waste"} typeStyle={label} />
      <Surface node="311:4355" box={[142, 168, 109, 96]} fill={"#edfbff"} radius={12} stroke={[1,"#c9d5de"]} />
      <Artwork node="311:4363" box={[182.5, 180, 28, 28]} source={require('../../../../assets/figma/mobile/ed756.svg')} />
      <Copy node="311:4358" box={[146, 214, 101, 22]} text={"320"} typeStyle={value} />
      <Copy node="311:4357" box={[146, 239, 101, 16]} text={"Events"} typeStyle={label} />
      <Surface node="311:4345" box={[261, 168, 109, 96]} fill={"#edfbff"} radius={12} stroke={[1,"#c9d5de"]} />
      <Artwork node="311:4369" box={[301.5, 182, 28, 23.6]} source={require('../../../../assets/figma/mobile/12dc5-ocean.svg')} />
      <Copy node="311:4348" box={[265, 214, 101, 22]} text={"12,500"} typeStyle={value} />
      <Copy node="311:4347" box={[265, 239, 101, 16]} text={"Volunteers"} typeStyle={label} />
      <Copy node="311:4488" box={[23, 134, 347, 24]} text={"Connecting & taking action for our oceans"} typeStyle={{"fontFamily":"AfacadFlux_500Medium","fontSize":19,"lineHeight":24,"color":"#062840","textAlign":"left"}} />
      <FlowSection top={276} padding={23}>
        <View style={s.mapLinks}>
          {mapLinks.map(([node, label, target]) => (
            <Pressable
              key={node}
              testID={node}
              accessibilityRole="button"
              onPress={() => c.go(target)}
              style={({ pressed }) => [s.link, pressed && s.linkPressed]}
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
  mapLinks: { flexDirection: 'row', gap: 10 },
  link: {
    flex: 1, minHeight: 44, paddingHorizontal: 12, paddingVertical: 8,
    alignItems: 'center', justifyContent: 'center', borderRadius: 22,
    backgroundColor: '#a5e0f2',
  },
  linkPressed: { backgroundColor: '#43c4d6' },
  linkText: { color: '#3f596b', textAlign: 'center', fontFamily: 'AfacadFlux_600SemiBold', fontSize: 16, lineHeight: 20 },
  map: { width: '100%', aspectRatio: 350 / 345, borderRadius: 10, overflow: 'hidden' },
  heading: { marginTop: 8, color: '#091727', fontFamily: 'AfacadFlux_700Bold', fontSize: 20, lineHeight: 24 },
});
