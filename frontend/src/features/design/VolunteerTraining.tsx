import { tr, uiLocale } from '../../i18n/messages';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Frame } from './components';
import { FlowSection, SmallButton, useLiveData } from './live';
import { VolunteerQuiz } from './VolunteerLists';
import { lessons } from './volunteer';
import { volunteerLessons } from './volunteerLessonContent';

const titles = ['Verify report', 'Create event', 'Safety & rescue'];
const descriptions = [
  'Check photos, locations and severity before approving a report.',
  'Prepare a beach cleanup from the first site survey to the event recap.',
  'Protect yourself and avoid causing extra harm to marine life.',
];
const checklist = [
  ['1335:5011', 'Protective gloves'],
  ['1335:5022', 'Shoes with good grip'],
  ['1335:5029', 'Drinking water and personal items'],
  ['1335:5037', 'Phone with enough battery'],
  ['1335:5045', 'Know the first-aid spot and assembly point'],
  ['1335:5054', 'Know whom to contact in an emergency'],
];
function Header({ title, back }: { title: string; back: () => void }) {
  return (
    <View style={s.header}>
      <SmallButton label={tr('Back')} onPress={back} />
      <Text style={s.tag}>{tr(title)}</Text>
    </View>
  );
}
function Hero({
  title,
  body,
  art,
  progress,
  eyebrow,
}: {
  title: string;
  body: string;
  art?: number;
  progress?: number;
  eyebrow?: string;
}) {
  return (
    <View style={s.hero}>
      <Image
        source={require('../../../assets/figma/mobile/37b9e.svg')}
        contentFit="fill"
        style={StyleSheet.absoluteFill}
      />
      <View style={s.heroRow}>
        <View style={{ flex: 1, gap: 5 }}>
          {eyebrow && <Text style={s.eyebrow}>{eyebrow}</Text>}
          <Text style={s.heroTitle}>{title}</Text>
          <Text style={s.heroBody}>{body}</Text>
        </View>
        {!!art && <Image source={art} contentFit="contain" style={s.art} />}
      </View>
      {progress != null && (
        <View
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: 3, now: progress }}
          style={{ gap: 6 }}
        >
          <Text style={s.eyebrow}>{tr('{progress}/3 lessons completed', { progress })}</Text>
          <View style={s.track}>
            <View style={[s.fill, { width: ((progress / 3) * 100 + '%') as `${number}%` }]} />
          </View>
        </View>
      )}
    </View>
  );
}
export function VolunteerTraining() {
  const { c, data, loading } = useLiveData(),
    v = c.values;
  const mine = data.applications.find((a) => a.user_id === c.user?.id);
  const done = Math.max(0, Math.min(3, mine?.lessons || 0)),
    passed = (mine?.quiz_score ?? 0) >= 8,
    approved = mine?.status === 'approved';
  const status = c.id === '1335:4104',
    overview = c.id === '1335:4216',
    index = lessons.indexOf(c.id);
  const name = status ? 'Application status' : overview ? 'Volunteer training' : titles[index];
  const action = (label: string, onPress: () => void) => (
    <Pressable accessibilityRole="button" style={s.button} onPress={onPress}>
      <Text style={s.buttonText}>{tr(label)}</Text>
    </Pressable>
  );
  const showQuiz = overview && approved && done === 3 && v.showTrainingQuiz === 'yes';
  const back = showQuiz ? () => c.setValue('showTrainingQuiz', '') : c.back;
  return (
    <Frame id={c.id} width={393} height={852} background="#fff">
      <FlowSection top={68}>
        <Header title={tr(name)} back={back} />
        {status ? (
          <>
            <Hero
              title={
                mine
                  ? tr('Application {status}', { status: mine.status })
                  : loading
                    ? tr('Loading application…')
                    : tr('No application yet')
              }
              body={
                mine?.status === 'pending'
                  ? tr(
                      'A reviewer will check your application. You can return here to follow the decision.',
                    )
                  : mine
                    ? tr('Your application decision is available.')
                    : tr('Check the requirements and apply to become a volunteer.')
              }
              art={require('../../../assets/figma/mobile/24c0d.svg')}
            />
            {mine && (
              <View style={s.card}>
                <Text style={s.heading}>{tr('Application progress')}</Text>
                {[
                  ['Application submitted', new Date(mine.submitted_at).toLocaleString(uiLocale())],
                  ['Eligibility checked', 'Age and report requirements met'],
                  [
                    'Review',
                    mine.reviewed_at
                      ? new Date(mine.reviewed_at).toLocaleString(uiLocale())
                      : 'Waiting for a reviewer',
                  ],
                  ['Decision', mine.status],
                ].map(([a, b]) => (
                  <View key={a} style={s.step}>
                    <Text style={s.itemTitle}>{tr(a)}</Text>
                    <Text style={s.body}>{tr(b)}</Text>
                  </View>
                ))}
              </View>
            )}
            {action(approved ? 'Open training' : mine ? 'View updates' : 'Check eligibility', () =>
              c.go(approved ? '1335:4216' : mine ? '1358:343' : '1335:4001'),
            )}
          </>
        ) : showQuiz ? (
          <VolunteerQuiz />
        ) : overview ? (
          <>
            <Hero
              title={data.profile.display_name || tr('Volunteer training')}
              eyebrow={tr('TRAINEE VOLUNTEER')}
              progress={done}
              body={
                approved
                  ? passed
                    ? tr(
                        'You passed the knowledge test. Explore events to put your training into practice.',
                      )
                    : tr('Complete three lessons and score at least 8/10 on the knowledge test.')
                  : tr('Training progress opens after your application is approved.')
              }
            />
            <Text style={s.heading}>{tr('Unlock roadmap')}</Text>
            {titles.map((t, i) => (
              <Pressable
                key={t}
                accessibilityRole="button"
                onPress={() => c.go(lessons[i])}
                style={s.card}
              >
                <Text style={s.itemTitle}>
                  {i + 1}. {tr(t)}
                </Text>
                <Text style={s.body}>
                  {i < done ? tr('Completed') : i === done ? tr('Next lesson') : tr('Read lesson')}
                </Text>
              </Pressable>
            ))}
            <View style={s.card}>
              <Text style={s.itemTitle}>{tr('Knowledge test')}</Text>
              <Text style={s.body}>
                {mine?.quiz_score == null ? tr('10 questions · pass at 8/10') : mine.quiz_score + '/10'}
              </Text>
            </View>
            {action(
              !approved
                ? 'View application'
                : done < 3
                  ? 'Continue training'
                  : passed
                    ? 'Explore events'
                    : 'Start quiz',
              !approved ? () => c.go('1335:4104') : c.binding.actions['1335:4326'],
            )}
          </>
        ) : (
          index >= 0 && (
            <>
              <Hero
                title={tr(titles[index])}
                eyebrow={tr('LESSON 0{value} / 03', { value: index + 1 })}
                body={tr(descriptions[index])}
                progress={done}
                art={
                  [
                    require('../../../assets/figma/mobile/3b013.svg'),
                    require('../../../assets/figma/mobile/81788.png'),
                    require('../../../assets/figma/mobile/c598f.svg'),
                  ][index]
                }
              />
              {volunteerLessons[index].map((section) => (
                <View key={section.title} style={s.card}>
                  <Text style={s.itemTitle}>{tr(section.title)}</Text>
                  {section.lines.map((line) => (
                    <View key={line} style={s.line}>
                      <View style={s.dot} />
                      <Text style={[s.body, { flex: 1 }]}>{tr(line)}</Text>
                    </View>
                  ))}
                </View>
              ))}
              {index === 2 && (
                <View style={s.card}>
                  <Text style={s.itemTitle}>{tr('Safety checklist')}</Text>
                  {checklist.map(([key, label]) => {
                    const checked = (v.safetyChecklist || '').split('|').includes(key);
                    return (
                      <Pressable
                        key={key}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked }}
                        aria-checked={checked}
                        onPress={c.binding.actions[key]}
                        style={s.line}
                      >
                        <Text style={s.check}>{checked ? '☑' : '☐'}</Text>
                        <Text style={[s.body, { flex: 1 }]}>{tr(label)}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              )}
              {action(
                !approved
                  ? 'View application'
                  : index > done
                    ? 'Continue previous lesson'
                    : index === 2
                      ? 'Complete training'
                      : 'Continue lesson',
                !approved
                  ? () => c.go('1335:4104')
                  : index > done
                    ? () => c.go(lessons[done])
                    : c.binding.actions[['1335:4525', '1335:4734', '1335:5058'][index]],
              )}
            </>
          )
        )}
      </FlowSection>
    </Frame>
  );
}
const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 4 },
  tag: {
    fontFamily: 'AfacadFlux_700Bold',
    fontSize: 19,
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 17,
    color: '#345968',
    backgroundColor: '#a5e0f2',
  },
  hero: {
    minHeight: 155,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#71cbd5',
    padding: 18,
    gap: 14,
    justifyContent: 'center',
  },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  art: { width: '28%', height: 86 },
  eyebrow: { fontSize: 14, lineHeight: 18, fontFamily: 'AfacadFlux_600SemiBold', color: '#124852' },
  heroTitle: { fontFamily: 'AfacadFlux_700Bold', fontSize: 24, lineHeight: 28, color: '#123d4d' },
  heroBody: { fontFamily: 'AfacadFlux_500Medium', fontSize: 16, lineHeight: 21, color: '#144653' },
  track: { height: 7, borderRadius: 6, backgroundColor: '#e4f8fc', overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: '#067f96' },
  heading: { fontFamily: 'AfacadFlux_700Bold', fontSize: 21, color: '#253d46' },
  card: {
    padding: 15,
    gap: 9,
    borderRadius: 15,
    borderColor: '#dbe4e7',
    borderWidth: 1,
    backgroundColor: '#fff',
  },
  step: { borderLeftWidth: 3, borderColor: '#79cfc2', paddingLeft: 12, gap: 2 },
  itemTitle: { fontFamily: 'AfacadFlux_700Bold', fontSize: 18, lineHeight: 23, color: '#293e46' },
  body: { fontFamily: 'AfacadFlux_400Regular', fontSize: 16, lineHeight: 21, color: '#405963' },
  line: { gap: 10, flexDirection: 'row', alignItems: 'center' },
  dot: { height: 6, width: 6, borderRadius: 3, backgroundColor: '#138c9f' },
  check: { fontSize: 23, color: '#117c91' },
  button: {
    minHeight: 47,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
    backgroundColor: '#087c91',
    paddingHorizontal: 12,
  },
  buttonText: { fontFamily: 'AfacadFlux_700Bold', fontSize: 18, color: '#fff' },
});
