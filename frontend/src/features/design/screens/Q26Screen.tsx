import { tr } from '../../../i18n/messages';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLiveData } from '../live';
import { Artwork, Copy, Frame, Link, Surface } from '../components';

function ReviewActions() {
  const { c, data } = useLiveData();
  const report = data.reports.find((row) => row.id === c.values.reportId);
  if (!report || !['submitted', 'reviewing'].includes(report.status)) {
    return (
      <View style={s.actions}>
        <Pressable accessibilityRole="button" style={s.secondary} onPress={() => c.go('292:4022')}>
          <Text style={s.label}>{tr('Review queue')}</Text>
        </Pressable>
      </View>
    );
  }
  return (
    <View style={s.actions}>
      <Pressable
        testID="692:915"
        accessibilityRole="button"
        style={s.secondary}
        onPress={() => c.go('689:426')}
      >
        <Text style={s.label}>{tr('Reject')}</Text>
      </Pressable>
      <Pressable
        testID="692:912"
        accessibilityRole="button"
        style={s.primary}
        onPress={() => c.go('689:327')}
      >
        <Text style={s.primaryLabel}>
          {report.status === 'reviewing' ? tr('Resolve') : tr('Accept')}
        </Text>
      </Pressable>
    </View>
  );
}
const s = StyleSheet.create({
  actions: {
    flexDirection: 'row',
    gap: 10,
    paddingVertical: 8,
    paddingHorizontal: 20,
    backgroundColor: '#fff',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: '#c9d5de',
  },
  primary: {
    flex: 1,
    minHeight: 44,
    padding: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: '#43c4d6',
  },
  secondary: {
    flex: 1,
    minHeight: 44,
    padding: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#0186a8',
  },
  label: { fontFamily: 'AfacadFlux_700Bold', fontSize: 16, color: '#08728a' },
  primaryLabel: { fontFamily: 'AfacadFlux_700Bold', fontSize: 16, color: '#083744' },
});

// Figma 692:816 · Q - 26
export function Q26Screen() {
  return (
    <Frame id="692:816" width={393.0} height={1638} background="#ffffff" bottomControls={<ReviewActions />}>
      <Surface node="692:817" box={[20, 66, 353, 1572]} fill={"#ffffff"} radius={24} />
      <Surface node="692:819" box={[20, 1312, 347, 208]} fill={"#ffffff"} radius={12} stroke={[0.5,"rgba(0,0,0,0.3)"]} />
      <Copy node="692:821" box={[42.88, 1324, 105, 25]} text={"Internal Notes"} typeStyle={{"fontFamily":"AfacadFlux_700Bold","fontSize":19,"lineHeight":22.8,"color":"#222222e5","textAlign":"left"}} />
      <Copy node="692:822" box={[42.89, 1346, 166, 16]} text={"For admins & field operations team"} typeStyle={{"fontFamily":"AfacadFlux_400Regular","fontSize":12,"lineHeight":14.4,"color":"#222222e5","textAlign":"left"}} />
      <Surface node="692:824" box={[43, 1370, 304, 29]} fill={"#fef2f2"} radius={8} stroke={[1,"#ffdbdb"]} />
      <Copy node="692:825" box={[71, 1375, 269, 22]} text={"Hidden from public users"} typeStyle={{"fontFamily":"AfacadFlux_400Regular","fontSize":10,"lineHeight":12.0,"color":"#222222e5","textAlign":"left"}} />
      <Artwork node="692:826" box={[53, 1378, 10, 12]} source={require('../../../../assets/figma/mobile/746fb.svg')} />
      <Surface node="692:828" box={[43, 1408, 304, 89]} fill={"#fafafa"} radius={8} stroke={[0.5,"#d9d9d9"]} />
      <Copy node="692:829" box={[53, 1416, 229, 16]} text={"Enter message for management for field team ..."} typeStyle={{"fontFamily":"AfacadFlux_400Regular","fontSize":12,"lineHeight":14.4,"color":"#222222b2","textAlign":"left"}} />
      <Surface node="692:831" box={[20, 989, 347, 304]} fill={"#ffffff"} radius={12} stroke={[0.5,"rgba(0,0,0,0.4)"]} />
      <Artwork node="692:833" box={[20, 1052, 350, 215]} fit="cover" source={require('../../../../assets/figma/mobile/a16d6.png')} />
      <Artwork node="692:835" box={[123, 1218, 20, 28]} source={require('../../../../assets/figma/mobile/03afd.svg')} />
      <Artwork node="692:836" box={[127, 1221, 12, 14]} source={require('../../../../assets/figma/mobile/2a782.svg')} />
      <Copy node="692:837" box={[118, 1246, 29, 13]} text={"Market"} typeStyle={{"fontFamily":"AfacadFlux_400Regular","fontSize":10,"lineHeight":12.0,"color":"#2b2b2b","textAlign":"left"}} />
      <Copy node="692:839" box={[42.88, 1001, 128, 25]} text={"Incident Location"} typeStyle={{"fontFamily":"AfacadFlux_700Bold","fontSize":19,"lineHeight":22.8,"color":"#222222e5","textAlign":"left"}} />
      <Copy node="692:840" box={[42.89, 1023, 143, 16]} text={"Cross-reference terrain & area"} typeStyle={{"fontFamily":"AfacadFlux_400Regular","fontSize":12,"lineHeight":14.4,"color":"#222222e5","textAlign":"left"}} />
      <Copy node="692:841" box={[281.73, 1004, 65, 16]} text={"Open Map →"} typeStyle={{"fontFamily":"AfacadFlux_700Bold","fontSize":12,"lineHeight":14.4,"color":"#0186a8","textAlign":"right"}} />
      <Surface node="692:843" box={[20, 598, 350, 372]} fill={"#ffffff"} radius={16} stroke={[0.5,"rgba(0,0,0,0.4)"]} />
      <Copy node="692:846" box={[308, 915, 39, 16]} text={""} typeStyle={{"fontFamily":"AfacadFlux_700Bold","fontSize":14,"lineHeight":16,"color":"#000000","textAlign":"left"}} />
      <Surface node="692:848" box={[267, 936, 79, 4]} fill={"#76d0c1"} radius={2} stroke={[0.5,"rgba(0,0,0,0.6)"]} />
      <Surface node="692:849" box={[267, 936, 64, 4]} fill={"#178b72"} radius={2} stroke={[0.5,"rgba(0,0,0,0.6)"]} />
      <Copy node="692:851" box={[104, 907, 57, 16]} text={""} typeStyle={{"fontFamily":"AfacadFlux_700Bold","fontSize":14,"lineHeight":16,"color":"#222222e5","textAlign":"left"}} />
      <Copy node="692:852" box={[104, 928, 118, 16]} text={""} typeStyle={{"fontFamily":"AfacadFlux_400Regular","fontSize":12,"lineHeight":14.4,"color":"#222222b2","textAlign":"left"}} />
      <Surface node="692:854" box={[42, 903, 45, 45]} fill={"#dbf3fa"} radius={29} />
      <Copy node="692:855" box={[56, 918, 18, 16]} text={""} typeStyle={{"fontFamily":"AfacadFlux_700Bold","fontSize":14,"lineHeight":16,"color":"#222222e5","textAlign":"left"}} />
      <Copy node="692:856" box={[42, 875, 190, 23]} text={"Reporter"} typeStyle={{"fontFamily":"AfacadFlux_700Bold","fontSize":17,"lineHeight":22.8,"color":"#727272","textAlign":"left"}} />
      <Artwork node="692:857" box={[20, 862.3, 350, 0.7]} source={require('../../../../assets/figma/mobile/d3fcc.svg')} />
      <Copy node="692:860" box={[104, 801, 137, 16]} text={""} typeStyle={{"fontFamily":"AfacadFlux_700Bold","fontSize":14,"lineHeight":16,"color":"#222222e5","textAlign":"left"}} />
      <Copy node="692:861" box={[104, 821.67, 151, 16]} text={""} typeStyle={{"fontFamily":"AfacadFlux_400Regular","fontSize":12,"lineHeight":14.4,"color":"#222222b2","textAlign":"left"}} />
      <Artwork node="692:862" box={[42, 799, 45, 45]} source={require('../../../../assets/figma/mobile/f4459.svg')} />
      <Surface node="692:866" box={[289, 807, 58, 29]} fill={"#ffffff"} radius={8} stroke={[0.5,"rgba(1,134,168,0.3)"]} />
      <Copy node="692:867" box={[306, 810, 25, 16]} text={"Copy"} typeStyle={{"fontFamily":"AfacadFlux_700Bold","fontSize":12,"lineHeight":14.4,"color":"#0186a8","textAlign":"left"}} />
      <Copy node="692:868" box={[42, 771, 190, 23]} text={"GPS Coordinates"} typeStyle={{"fontFamily":"AfacadFlux_700Bold","fontSize":17,"lineHeight":22.8,"color":"#727272","textAlign":"left"}} />
      <Artwork node="692:869" box={[20, 755.3, 350, 0.7]} source={require('../../../../assets/figma/mobile/d3fcc.svg')} />
      <Copy node="692:871" box={[43, 617, 190, 23]} text={""} typeStyle={{"fontFamily":"AfacadFlux_700Bold","fontSize":19,"lineHeight":22.8,"color":"#2b2b2b","textAlign":"left"}} />
      <Copy node="692:872" box={[43, 639, 164, 23]} text={""} typeStyle={{"fontFamily":"AfacadFlux_400Regular","fontSize":12,"lineHeight":22.8,"color":"#2b2b2b","textAlign":"left"}} />
      <Copy node="692:873" box={[42, 660, 304, 88]} text={""} typeStyle={{"fontFamily":"AfacadFlux_400Regular","fontSize":15,"lineHeight":17,"color":"#0f172a","textAlign":"left"}} />
      <Surface node="692:875" box={[20, 130, 350, 449]} fill={"#ffffff"} radius={16} stroke={[0.5,"rgba(0,0,0,0.4)"]} />
      <Copy node="692:877" box={[43, 144, 111, 23]} text={"Field Evidence"} typeStyle={{"fontFamily":"AfacadFlux_700Bold","fontSize":19,"lineHeight":22.8,"color":"#2b2b2b","textAlign":"left"}} />
      <Copy node="692:878" box={[43, 170, 146, 14]} text={""} typeStyle={{"fontFamily":"AfacadFlux_400Regular","fontSize":12,"lineHeight":22.8,"color":"#2b2b2b","textAlign":"left"}} />
      <Artwork node="692:880" box={[43, 518.3, 304, 0.7]} source={require('../../../../assets/figma/mobile/d4ee6.svg')} />
      <Copy node="692:881" box={[43, 468, 211, 14]} text={"Original EXIF Data"} typeStyle={{"fontFamily":"AfacadFlux_700Bold","fontSize":14,"lineHeight":14,"color":"#0f172a","textAlign":"left"}} />
      <Copy node="692:883" box={[43, 497, 120, 14]} text={"Capture Date & Time"} typeStyle={{"fontFamily":"AfacadFlux_400Regular","fontSize":13,"lineHeight":14,"color":"#0f172a","textAlign":"left"}} />
      <Copy node="692:884" box={[214, 497, 133, 14]} text={""} typeStyle={{"fontFamily":"AfacadFlux_400Regular","fontSize":13,"lineHeight":14,"color":"#0f172a","textAlign":"right"}} />
      <Copy node="692:886" box={[214, 525, 133, 14]} text={""} typeStyle={{"fontFamily":"AfacadFlux_400Regular","fontSize":13,"lineHeight":14,"color":"#0f172a","textAlign":"right"}} />
      <Copy node="692:887" box={[43, 525, 47, 14]} text={"Device"} typeStyle={{"fontFamily":"AfacadFlux_400Regular","fontSize":13,"lineHeight":14,"color":"#0f172a","textAlign":"left"}} />
      <Copy node="692:889" box={[214, 553, 133, 14]} text={""} typeStyle={{"fontFamily":"AfacadFlux_400Regular","fontSize":13,"lineHeight":14,"color":"#0f172a","textAlign":"right"}} />
      <Copy node="692:890" box={[43, 553, 136, 14]} text={"Submission Time Offset"} typeStyle={{"fontFamily":"AfacadFlux_400Regular","fontSize":13,"lineHeight":14,"color":"#0f172a","textAlign":"left"}} />
      <Artwork node="692:891" box={[43, 490.3, 304, 0.7]} source={require('../../../../assets/figma/mobile/d4ee6.svg')} />
      <Artwork node="692:892" box={[43, 546.3, 304, 0.7]} source={require('../../../../assets/figma/mobile/d4ee6.svg')} />
      <Artwork node="692:895" box={[20, 196, 350, 200]} fit="cover" source={require('../../../../assets/figma/mobile/7120a.jpg')} />
      <Surface node="692:897" box={[31, 207, 59, 26]} fill={"#e3f3f7"} radius={12} />
      <Copy node="692:898" box={[40, 213, 42, 14]} text={""} typeStyle={{"fontFamily":"AfacadFlux_700Bold","fontSize":10,"lineHeight":22.8,"color":"#2b2b2b","textAlign":"left"}} />
      <Artwork node="692:899" box={[251, 408, 96, 44]} radius={5} fit="cover" source={require('../../../../assets/figma/mobile/d0fe7.jpg')} />
      <Artwork node="692:900" box={[148, 408, 96, 44]} radius={5} fit="cover" source={require('../../../../assets/figma/mobile/6e400.jpg')} />
      <Artwork node="692:901" box={[43, 408, 96, 44]} radius={5} fit="cover" source={require('../../../../assets/figma/mobile/7120a.jpg')} />
      <Artwork node="692:903" box={[21, 67, 43, 43]} source={require('../../../../assets/figma/mobile/ac3a3.svg')} />
      <Surface node="692:907" box={[95, 66, 200, 43]} fill={"#a5e0f2"} radius={20} />
      <Copy node="692:908" box={[125, 73, 152, 27]} text={"\rReport Details\r"} typeStyle={{"fontFamily":"AfacadFlux_700Bold","fontSize":20,"lineHeight":24.0,"color":"#3f596b","textAlign":"left"}} />
      <Link node="692:903" box={[21, 67, 43, 43]} to="722:6967" label={"Q - 37"} />
    </Frame>
  );
}
