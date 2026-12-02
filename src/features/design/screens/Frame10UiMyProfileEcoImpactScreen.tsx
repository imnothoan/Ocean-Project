import { MonthlyChart } from '../Learning';
import { BadgeMedal } from '../BadgeCollection';
import { badges, badgeProgress } from '../badges';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { FlowSection, useLiveData } from '../live';
import { Artwork, Copy, Footer, Frame, Link, Surface } from '../components';

// Figma 666:3592 · 10_UI_My_Profile_Eco_Impact
export function Frame10UiMyProfileEcoImpactScreen() {
  const { c, data } = useLiveData();
  const { labels, actions } = c.binding;
  const metrics = data.badgeMetrics ?? {};
  const highlights = badges.filter(badge => badge.title === 'First Cleanup' || badge.title === 'Wildlife Friend');
  const shortcuts = [
    { id: '721:342', title: 'Achievements & badges', subtitle: labels['721:345'], open: () => c.go('218:2549') },
    { id: '721:348', title: 'Points history', subtitle: 'View transactions', open: () => c.go('263:2756') },
    { id: '721:354', title: 'Rewards', subtitle: labels['721:357'], open: () => c.go('240:442') },
    { id: '721:360', title: labels['721:362'], subtitle: c.user ? data.saved.length + ' saved guides' : 'Waste, wildlife and green living', open: actions['721:360'] },
    { id: 'profile-volunteer', title: 'Volunteering', subtitle: 'Applications, training and updates', open: () => c.go('1358:343') },
  ];
  return (
    <Frame id="666:3592" width={393.0} height={1189.4} background={"#ffffff"}>
      <Copy node="666:3898" box={[111, 64, 157, 26]} text={"Community member"} typeStyle={{"fontFamily":"AfacadFlux_700Bold","fontSize":19,"lineHeight":22.8,"color":"#091727","textAlign":"left"}} />
      <Copy node="666:3913" box={[19, 242, 104, 29]} text={"Your impact"} typeStyle={{"fontFamily":"AfacadFlux_500Medium","fontSize":22,"lineHeight":26.4,"color":"#091727","textAlign":"left"}} />
      <Copy node="721:239" box={[133, 250, 125, 19]} text={"(eco-impact overview)"} typeStyle={{"fontFamily":"AfacadFlux_400Regular","fontSize":14,"lineHeight":16.8,"color":"#3f596b","textAlign":"left"}} />
      <Artwork node="666:3959" box={[29, 59, 68, 68]} source={require('../../../../assets/figma/mobile/393ba.svg')} />
      <Copy node="666:3960" box={[58, 81, 10, 24]} text={"H"} typeStyle={{"fontFamily":"AfacadFlux_700Bold","fontSize":17.68000030517578,"lineHeight":21.22,"color":"#000000","textAlign":"center"}} />
      <Copy node="666:3961" box={[111, 93, 158, 19]} text={"Eco Explorer · Level 4"} typeStyle={{"fontFamily":"AfacadFlux_400Regular","fontSize":12,"lineHeight":14.4,"color":"#3f596b","textAlign":"left"}} />
      <Artwork node="666:3962" box={[111, 115, 102, 24]} source={require('../../../../assets/figma/mobile/c2f6b.svg')} />
      <Copy node="666:3963" box={[137, 119, 51, 16]} text={"Edit profile"} typeStyle={{"fontFamily":"AfacadFlux_700Bold","fontSize":12,"lineHeight":14.4,"color":"#3f596b","textAlign":"center"}} />
      <Artwork node="666:3964" box={[278, 70, 94, 25]} source={require('../../../../assets/figma/mobile/803e2.svg')} />
      <Copy node="666:3965" box={[297, 74.56, 56, 16]} text={"RANK #128"} typeStyle={{"fontFamily":"AfacadFlux_700Bold","fontSize":12,"lineHeight":14.4,"color":"#3f596b","textAlign":"center"}} />
      <Artwork node="666:3966" box={[18.5, 149.5, 354, 79]} source={require('../../../../assets/figma/mobile/755a9.svg')} />
      <Copy node="666:3967" box={[24, 163, 101, 21]} text={"2,460"} typeStyle={{"fontFamily":"AfacadFlux_700Bold","fontSize":16,"lineHeight":19.2,"color":"#0186a8","textAlign":"center"}} />
      <Copy node="666:3968" box={[50.5, 191.5, 48, 16]} text={"Eco points"} typeStyle={{"fontFamily":"AfacadFlux_400Regular","fontSize":12,"lineHeight":14.4,"color":"#7b92a1","textAlign":"center"}} />
      <Copy node="666:3969" box={[141, 163, 108, 21]} text={"7 days"} typeStyle={{"fontFamily":"AfacadFlux_700Bold","fontSize":16,"lineHeight":19.2,"color":"#0186a8","textAlign":"center"}} />
      <Copy node="666:3970" box={[179.5, 191.5, 31, 16]} text={"Streak"} typeStyle={{"fontFamily":"AfacadFlux_400Regular","fontSize":12,"lineHeight":14.4,"color":"#7b92a1","textAlign":"center"}} />
      <Copy node="666:3971" box={[262, 163, 106, 21]} text={"18"} typeStyle={{"fontFamily":"AfacadFlux_700Bold","fontSize":16,"lineHeight":19.2,"color":"#0186a8","textAlign":"center"}} />
      <Copy node="666:3972" box={[293, 191.5, 45, 16]} text={"Cleanups"} typeStyle={{"fontFamily":"AfacadFlux_400Regular","fontSize":12,"lineHeight":14.4,"color":"#7b92a1","textAlign":"center"}} />
      <Artwork node="666:3973" box={[134.6, 163.6, 0.8, 50.8]} source={require('../../../../assets/figma/mobile/ba3de.svg')} />
      <Artwork node="666:3974" box={[254.6, 163.6, 0.8, 50.8]} source={require('../../../../assets/figma/mobile/ba3de.svg')} />
      <Copy node="666:3976" box={[319, 247.5, 53, 16]} text={"This month"} typeStyle={{"fontFamily":"AfacadFlux_400Regular","fontSize":12,"lineHeight":14.4,"color":"#7b92a1","textAlign":"right"}} />
      <Artwork node="666:3977" box={[19, 270, 113, 87]} source={require('../../../../assets/figma/mobile/26c1f.svg')} />
      <Artwork node="666:3978" box={[31.87, 285.83, 17.26, 7.76]} source={require('../../../../assets/figma/mobile/9ec7f.svg')} />
      <Copy node="666:3980" box={[31, 304, 86, 21]} text={"42 kg"} typeStyle={{"fontFamily":"AfacadFlux_700Bold","fontSize":16,"lineHeight":19.2,"color":"#091727","textAlign":"left"}} />
      <Artwork node="666:3982" box={[139, 270, 113, 87]} source={require('../../../../assets/figma/mobile/26c1f.svg')} />
      <Artwork node="666:3983" box={[152.66, 284.25, 15.68, 13.3]} source={require('../../../../assets/figma/mobile/ad9d0.svg')} />
      <Copy node="666:3986" box={[151, 304, 86, 21]} text={"6"} typeStyle={{"fontFamily":"AfacadFlux_700Bold","fontSize":16,"lineHeight":19.2,"color":"#091727","textAlign":"left"}} />
      <Copy node="666:3987" box={[151, 330.5, 85, 16]} text={"Species protected"} typeStyle={{"fontFamily":"AfacadFlux_400Regular","fontSize":12,"lineHeight":14.4,"color":"#3f596b","textAlign":"left"}} />
      <Artwork node="666:3988" box={[259, 270, 113, 87]} source={require('../../../../assets/figma/mobile/26c1f.svg')} />
      <Artwork node="666:3989" box={[272.66, 282.66, 15.68, 15.68]} source={require('../../../../assets/figma/mobile/6c2c9.svg')} />
      <Copy node="666:3992" box={[271, 304, 86, 21]} text={"18"} typeStyle={{"fontFamily":"AfacadFlux_700Bold","fontSize":16,"lineHeight":19.2,"color":"#091727","textAlign":"left"}} />
      <Copy node="666:3993" box={[271, 330.5, 45, 16]} text={"Cleanups"} typeStyle={{"fontFamily":"AfacadFlux_400Regular","fontSize":12,"lineHeight":14.4,"color":"#3f596b","textAlign":"left"}} />
      <Surface node="721:272" box={[22, 509, 348, 238.42]} fill={"#edfbff"} radius={10} stroke={[1,"#c9d5de"]} />
      <Copy node="721:273" box={[324, 519.68, 37, 16.46]} text={"Unit: kg"} typeStyle={{"fontFamily":"AfacadFlux_400Regular","fontSize":12,"lineHeight":14.4,"color":"#2b2b2b","textAlign":"right"}} />
      <Copy node="721:274" box={[31, 517.62, 193, 20.57]} text={"Monthly Waste Collected (2026)"} typeStyle={{"fontFamily":"AfacadFlux_400Regular","fontSize":15,"lineHeight":18.0,"color":"#2b2b2b","textAlign":"left"}} />
      <Artwork node="721:310" box={[53, 545.91, 1, 186.17]} source={require('../../../../assets/figma/mobile/1d521.svg')} />
      <Copy node="666:3981" box={[31, 330.5, 75, 16]} text={"Waste collected"} typeStyle={{"fontFamily":"AfacadFlux_400Regular","fontSize":12,"lineHeight":14.4,"color":"#3f596b","textAlign":"left"}} />
      <Artwork node="721:367" box={[19, 382, 353, 115]} source={require('../../../../assets/figma/mobile/1f702.svg')} />
      <Artwork node="721:368" box={[45, 411, 54, 54]} source={require('../../../../assets/figma/mobile/a2500.svg')} />
      <Artwork node="721:369" box={[60.87, 426.2, 22.88, 24.18]} source={require('../../../../assets/figma/mobile/09008.svg')} />
      <Copy node="721:371" box={[120, 400, 228, 16]} text={"LEVEL 4"} typeStyle={{"fontFamily":"AfacadFlux_700Bold","fontSize":12,"lineHeight":14.4,"color":"#ffffff","textAlign":"left"}} />
      <Copy node="721:372" box={[120, 416, 228, 27]} text={"Eco Guardian"} typeStyle={{"fontFamily":"AfacadFlux_700Bold","fontSize":20,"lineHeight":24.0,"color":"#ffffff","textAlign":"left"}} />
      <Copy node="721:373" box={[120, 443, 228, 16]} text={"2,460 / 3,000 XP"} typeStyle={{"fontFamily":"AfacadFlux_400Regular","fontSize":12,"lineHeight":14.4,"color":"#ffffff","textAlign":"left"}} />
      <Artwork node="721:374" box={[120, 464, 228, 6]} source={require('../../../../assets/figma/mobile/46419.svg')} />
      <Artwork node="721:375" box={[120, 464, 187, 6]} source={require('../../../../assets/figma/mobile/16d7e.svg')} />
      <Copy node="721:376" box={[120, 477, 228, 16]} text={"540 XP to Level 5"} typeStyle={{"fontFamily":"AfacadFlux_400Regular","fontSize":12,"lineHeight":14.4,"color":"#ffffff","textAlign":"left"}} />
      <Copy node="721:240" box={[193, 354, 179, 23]} text={"View Network Impact"} typeStyle={{"fontFamily":"AfacadFlux_400Regular","fontSize":17,"lineHeight":20.4,"color":"#3f596b","textAlign":"right","fontStyle":"italic"}} />
      <Artwork node="721:900" box={[339, 110, 23, 25]} source={require('../../../../assets/figma/mobile/91f35.svg')} />
      <Copy node="737:908" box={[19, 228, 144, 20]} text={"Go to Admin Dashboard"} typeStyle={{"fontFamily":"AfacadFlux_400Regular","fontSize":15,"lineHeight":18.0,"color":"#091727","textAlign":"left"}} />
      <Artwork node="1278:247" box={[292, 357, 100, 100]} source={require('../../../../assets/figma/mobile/2d12f.svg')} />
      <Artwork node="1278:265" box={[326, 381, 44, 44]} source={require('../../../../assets/figma/mobile/73988.svg')} />
      <Link node="721:239" box={[133, 250, 125, 19]} to="311:1280" label={"Frame 10 - Eco-Impact Metrics"} />
      <Link node="759:518" box={[111, 115, 102, 24]} to="666:4366" label={"11_UI_Edit_Profile"} />
      <Link node="759:521" box={[278, 70, 94, 25]} to="238:299" label={"14_UI_Leaderboard"} />
      <Link node="759:523" box={[51, 163, 48, 45]} to="263:2756" label={"15_UI_Points_History"} />
      <Link node="759:548" box={[174, 163, 42, 45]} to="670:5000" label={"18_UI_Daily_Mission"} />
      <Artwork node="monthChart" box={[33,548,324,185]} content={<MonthlyChart/>}/>
      <Link node="721:275" box={[29, 546, 333, 196]} to="263:2756" label="Your points history" />
      <Link node="721:240" box={[193, 354, 179, 23]} to="311:488" label={"Frame 2 - Community Dashboard"} />
      <Link node="721:900" box={[339, 110, 23, 25]} to="311:1506" label={"Frame 12 - Export & Share"} />
      <Link node="737:908" box={[19, 228, 144, 20]} to="722:6967" label={"Q - 37"} />
      <FlowSection top={760} padding={22}>
        <Text accessibilityRole="header" style={s.heading}>Badges &amp; achievements</Text>
        {highlights.map(badge => (
          <Pressable
            key={badge.title}
            accessibilityRole="button"
            accessibilityLabel={badge.title}
            onPress={() => {
              c.setValue('badgeTitle', badge.title);
              c.go('670:4529');
            }}
            style={s.highlight}
          >
            <View style={s.medal}>
              <BadgeMedal badge={badge} />
            </View>
            <View style={s.copy}>
              <Text style={s.highlightTitle}>{badge.title}</Text>
              <Text style={s.caption}>{badgeProgress(badge, metrics) === badge.target ? 'Earned' : badge.goal}</Text>
            </View>
          </Pressable>
        ))}
        <Text accessibilityRole="header" style={[s.heading, s.journeyHeading]}>Your journey</Text>
        {shortcuts.map(({ id, title, subtitle, open }) => (
          <Pressable key={id} accessibilityRole="button" testID={id} onPress={open} style={s.row}>
            <Image source={require('../../../../assets/figma/mobile/a54be.svg')} accessible={false}
              contentFit="fill" style={StyleSheet.absoluteFill} />
            <View style={s.copy}>
              <Text style={s.rowTitle}>{title}</Text>
              <Text style={s.caption}>{subtitle}</Text>
            </View>
            <Image source={require('../../../../assets/figma/mobile/6e0d0.svg')} accessible={false}
              contentFit="contain" style={s.chevron} />
          </Pressable>
        ))}
      </FlowSection>
      <Footer top={751} />
    </Frame>
  );
}

const s = StyleSheet.create({
  heading: { fontFamily: 'AfacadFlux_700Bold', color: '#091727', fontSize: 23, lineHeight: 29 },
  highlight: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, minHeight: 72,
    backgroundColor: '#edfbff', borderWidth: 1, borderColor: '#c9d5de', borderRadius: 10 },
  medal: { width: 54, height: 54, alignItems: 'center', justifyContent: 'center', borderRadius: 10, padding: 5, backgroundColor: '#a5e0f2' },
  highlightTitle: { fontFamily: 'AfacadFlux_600SemiBold', fontSize: 17, color: '#213e51' },
  copy: { flex: 1, gap: 2 },
  journeyHeading: { marginTop: 6 },
  row: { flexDirection: 'row', gap: 12, alignItems: 'center', paddingHorizontal: 16, paddingVertical: 8, minHeight: 48 },
  rowTitle: { fontFamily: 'AfacadFlux_700Bold', fontSize: 16, lineHeight: 20, color: '#091727' },
  caption: { fontFamily: 'AfacadFlux_400Regular', fontSize: 14, lineHeight: 18, color: '#4a6678' },
  chevron: { width: 7, height: 12 },
});
