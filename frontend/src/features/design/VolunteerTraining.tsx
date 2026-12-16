import { tr, uiLocale } from '../../i18n/messages';
import { Image } from 'expo-image';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Frame } from './components';
import { FlowSection, useLiveData } from './live';
import { api } from '../../lib/api';
import { result } from './workflow';
import { lessons } from './volunteer';
import {
  volunteerLessons,
  volunteerQuiz,
  type LessonBlock,
  type LessonSection,
} from './volunteerLessonContent';

// Q-42 / Q-43 / Q-44 hero titles and the header titles of the same frames.
const titles = ['Verify Report', 'Create Event', 'Safety & Rescue'];
const headers = ['Verify Report', 'Create Event', 'Training'];
const descriptions = [
  'Check images, locations and severity before approving a pollution report.',
  'Learn how to prepare and support a beach cleanup from survey to results.',
  'Protect yourself and avoid causing extra harm to marine life.',
];
const checklist = [
  ['1335:5011', 'Suitable protective gloves'],
  ['1335:5022', 'Shoes or sandals with good grip'],
  ['1335:5029', 'Drinking water and personal items'],
  ['1335:5037', 'Phone with enough battery'],
  ['1335:5045', 'Know the first-aid spot and assembly point'],
  ['1335:5054', 'Know whom to contact in an emergency'],
];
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
// ---------- Q-42 / Q-43 / Q-44 lesson screens ----------
const asset = {
  heroBg: [
    require('../../../assets/figma/mobile/q42-hero-bg.svg'),
    require('../../../assets/figma/mobile/q43-hero-bg.svg'),
    require('../../../assets/figma/mobile/q44-hero-bg.svg'),
  ],
  heroBack: [
    require('../../../assets/figma/mobile/q42-hero-back.svg'),
    require('../../../assets/figma/mobile/q43-hero-back.svg'),
    require('../../../assets/figma/mobile/q43-hero-back.svg'),
  ],
  bubble: require('../../../assets/figma/mobile/q4x-bubble.svg'),
  progressDot: require('../../../assets/figma/mobile/q4x-progress-dot.svg'),
  check: require('../../../assets/figma/mobile/q4x-check.svg'),
  warning: require('../../../assets/figma/mobile/q42-warning.svg'),
  bullet: require('../../../assets/figma/mobile/q4x-bullet.svg'),
  important: require('../../../assets/figma/mobile/q44-icon-important.svg'),
  chipMark: require('../../../assets/figma/mobile/q44-chip-mark.svg'),
  dont: [
    require('../../../assets/figma/mobile/q44-dont-1.svg'),
    require('../../../assets/figma/mobile/q44-dont-2.svg'),
  ],
  do: [
    require('../../../assets/figma/mobile/q44-do-1.svg'),
    require('../../../assets/figma/mobile/q44-do-2.svg'),
  ],
  hazard: [
    require('../../../assets/figma/mobile/q44-hazard-1.svg'),
    require('../../../assets/figma/mobile/q44-hazard-2.svg'),
    require('../../../assets/figma/mobile/q44-hazard-3.svg'),
  ],
  countRing: require('../../../assets/figma/mobile/q44-count-ring.svg'),
  countInner: require('../../../assets/figma/mobile/q44-count-inner.svg'),
  tick: require('../../../assets/figma/mobile/q44-tick.svg'),
};
const iconSize = (w: number, h: number) => ({ width: w, height: h });
// Root sizes of the downloaded SVGs; the art is drawn at these sizes.
const doSizes = [iconSize(29.07, 29.07), iconSize(31.12, 31.12)];
const hazardSizes = [iconSize(29.63, 29.63), iconSize(31.12, 31.12), iconSize(31.12, 31.12)];

type SectionArt = { full?: number; bg?: string; icon?: number; size?: { width: number; height: number }; label?: string };
const sectionArt: SectionArt[][] = [
  [
    { bg: '#e3f8f8', icon: require('../../../assets/figma/mobile/q42-icon-camera.svg'), size: iconSize(22, 19.05) },
    { bg: '#d1fae599', icon: require('../../../assets/figma/mobile/q42-icon-location.svg'), size: iconSize(16, 19) },
    { full: require('../../../assets/figma/mobile/q42-icon-severity.svg') },
  ],
  [
    { bg: '#e3f8f8', icon: require('../../../assets/figma/mobile/q43-icon-site.svg'), size: iconSize(16, 19) },
    { bg: '#e3fcef', icon: require('../../../assets/figma/mobile/q43-icon-prep.svg'), size: iconSize(15, 19) },
    { bg: '#fffff0', icon: require('../../../assets/figma/mobile/q43-icon-checkin.svg'), size: iconSize(15, 19) },
    { bg: '#e3fcef', icon: require('../../../assets/figma/mobile/q43-icon-after.svg'), size: iconSize(20, 20) },
  ],
  [
    { full: require('../../../assets/figma/mobile/q44-icon-scenario1.svg'), label: '#53c5d4' },
    { full: require('../../../assets/figma/mobile/q44-icon-scenario2.svg'), label: '#d69e2e' },
    { full: require('../../../assets/figma/mobile/q44-icon-scenario3.svg'), label: '#3182ce' },
  ],
];
const checklistIcons = [
  [require('../../../assets/figma/mobile/q44-check-gloves.svg'), iconSize(18, 18)],
  [require('../../../assets/figma/mobile/q44-check-shoes.svg'), iconSize(18, 13)],
  [require('../../../assets/figma/mobile/q44-check-water.svg'), iconSize(13, 16)],
  [require('../../../assets/figma/mobile/q44-check-phone.svg'), iconSize(11, 16)],
  [require('../../../assets/figma/mobile/q44-check-firstaid.svg'), iconSize(16, 16)],
  [require('../../../assets/figma/mobile/q44-check-contact.svg'), iconSize(16, 16)],
] as const;

// Hero illustration pieces, placed from the hero's right edge as in Figma (hero width 352).
type ArtPiece = {
  right: number;
  top: number;
  w: number;
  h: number;
  src?: number;
  color?: string;
  radius?: number;
  topRadius?: number;
  rotate?: number;
};
const calendarTurn = 16.37;
const heroArt: ArtPiece[][] = [
  [
    { right: -11.35, top: 32, w: 131, h: 131, src: require('../../../assets/figma/mobile/q42-art-ring.svg') },
    { right: 5.38, top: 48.72, w: 97.55, h: 97.55, src: require('../../../assets/figma/mobile/abde0.png') },
    { right: 21.67, top: 40.36, w: 82.22, h: 100.87, src: require('../../../assets/figma/mobile/q42-art-report.svg') },
    { right: 86.17, top: 115.62, w: 27.87, h: 39.02, src: require('../../../assets/figma/mobile/q42-art-pin.svg') },
    { right: 34, top: 42, w: 11, h: 15, src: require('../../../assets/figma/mobile/q42-sparkle.svg') },
  ],
  [
    { right: -9, top: 27, w: 139, h: 139, src: require('../../../assets/figma/mobile/q43-art-ring.svg') },
    { right: 8.75, top: 44.74, w: 103.51, h: 103.51, src: require('../../../assets/figma/mobile/81788.png') },
    { right: 103.26, top: 39.27, w: 17.31, h: 24.55, src: require('../../../assets/figma/mobile/q43-sparkle.svg') },
    // Calendar drawn from rotated rectangles, as the Figma group is.
    { right: 19.1, top: 50.27, w: 87.2, h: 84.86, color: '#c4f1f9', radius: 8, rotate: calendarTurn },
    { right: 21.36, top: 53.65, w: 81.29, h: 79.1, color: '#fff', radius: 6, rotate: calendarTurn },
    { right: 12.61, top: 54.46, w: 81.29, h: 17.29, color: '#35abb9', topRadius: 6, rotate: calendarTurn },
    {
      right: 30.77,
      top: 99.77,
      w: 75.05,
      h: 28.47,
      rotate: calendarTurn,
      src: require('../../../assets/figma/mobile/q43-art-calendar-base.svg'),
    },
    { right: 76.63, top: 73.91, w: 15.14, h: 12.18, color: '#e2e8f0', radius: 3, rotate: calendarTurn },
    { right: 53.23, top: 80.71, w: 15.14, h: 12.18, color: '#e2e8f0', radius: 3, rotate: calendarTurn },
    { right: 29.83, top: 87.51, w: 15.14, h: 12.18, color: '#56af7f', radius: 3, rotate: calendarTurn },
    { right: 63.09, top: 41.36, w: 6.82, h: 12.28, color: '#e6fffa', radius: 3, rotate: calendarTurn },
    { right: 31.69, top: 50.86, w: 6.82, h: 12.28, color: '#e6fffa', radius: 3, rotate: calendarTurn },
    { right: 13.26, top: 118.38, w: 29.57, h: 41.4, src: require('../../../assets/figma/mobile/q43-art-pin.svg') },
    { right: 18.27, top: 123.84, w: 17.74, h: 17.74, src: require('../../../assets/figma/mobile/q43-art-pin-dot.svg') },
  ],
  [
    { right: -21, top: 22, w: 144, h: 144, src: require('../../../assets/figma/mobile/q44-art-ring.svg') },
    { right: 34.9, top: 34.89, w: 75.21, h: 75.21, src: require('../../../assets/figma/mobile/7bb30.png') },
    { right: 109, top: 31, w: 12, h: 18, src: require('../../../assets/figma/mobile/q44-sparkle.svg') },
    { right: -11.02, top: 31.98, w: 122.61, h: 122.61, src: require('../../../assets/figma/mobile/q44-art-buoy.svg') },
  ],
];
// Faint shapes behind the lesson cards: [source, width, height, top, left] relative to the first card.
const backdrops: [number, number, number, number, number][][] = [
  [[require('../../../assets/figma/mobile/q42-backdrop.svg'), 388.55, 1012.56, 26, -17]],
  [[require('../../../assets/figma/mobile/q43-backdrop.svg'), 383.5, 927, 112, -12.5]],
  [
    [require('../../../assets/figma/mobile/q44-backdrop.svg'), 389.7, 927, 112, -19],
    [require('../../../assets/figma/mobile/q44-backdrop-2.svg'), 389.7, 927, 1167, -21],
  ],
];

function LessonHero({ index, done }: { index: number; done: number }) {
  const percent = Math.round((done / 3) * 100);
  return (
    <View style={l.heroWrap}>
      <Image source={asset.heroBack[index]} contentFit="fill" style={StyleSheet.absoluteFill} />
      <View style={[l.hero, { minHeight: index === 0 ? 206 : 199, marginBottom: index === 0 ? 8 : 9 }]}>
        <Image source={asset.heroBg[index]} contentFit="fill" style={StyleSheet.absoluteFill} />
        {heroArt[index].map((a, i) => {
          const box = {
            position: 'absolute' as const,
            right: a.right,
            top: a.top,
            width: a.w,
            height: a.h,
            transform: a.rotate ? [{ rotate: a.rotate + 'deg' }] : undefined,
          };
          return a.src ? (
            <Image key={i} source={a.src} contentFit="fill" style={box} accessible={false} />
          ) : (
            <View
              key={i}
              style={[
                box,
                {
                  backgroundColor: a.color,
                  borderRadius: a.radius,
                  borderTopLeftRadius: a.topRadius ?? a.radius,
                  borderTopRightRadius: a.topRadius ?? a.radius,
                },
              ]}
            />
          );
        })}
        <Image
          source={asset.bubble}
          style={[l.bubble, index === 0 ? { left: 5, top: 170 } : { left: 229, top: 123 }]}
          accessible={false}
        />
        <View style={l.lessonChip}>
          <Text style={l.lessonChipText}>{tr('Lesson 0{value}/03', { value: index + 1 })}</Text>
        </View>
        <Text style={l.heroTitle}>{tr(titles[index])}</Text>
        <Text style={l.heroBody}>{tr(descriptions[index])}</Text>
        <View
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: 100, now: percent }}
          style={l.heroProgress}
        >
          <View style={l.heroProgressRow}>
            <Text style={l.heroProgressText}>{tr('Lesson Progress')}</Text>
            <Text style={l.heroProgressText}>{percent}%</Text>
          </View>
          <View style={l.heroTrack}>
            <View style={[l.heroFill, { width: (percent + '%') as `${number}%` }]} />
            <Image source={asset.progressDot} style={l.progressDot} accessible={false} />
          </View>
        </View>
      </View>
    </View>
  );
}

function SectionHeader({ lesson, index, section }: { lesson: number; index: number; section: LessonSection }) {
  const art = sectionArt[lesson][index];
  const title = tr(section.title);
  const heading =
    lesson === 0
      ? tr('Lesson {n}: {title}', { n: index + 1, title })
      : lesson === 1 && !section.tag
        ? tr('Step {n}: {title}', { n: index + 1, title })
        : title;
  return (
    <View style={l.sectionHead}>
      {art.full ? (
        <Image source={art.full} style={l.sectionIcon} accessible={false} />
      ) : (
        <View style={[l.sectionIcon, l.sectionIconBox, { backgroundColor: art.bg }]}>
          <Image source={art.icon} style={art.size} accessible={false} />
        </View>
      )}
      <View style={{ flex: 1, gap: 2 }}>
        {art.label && (
          <Text style={[l.scenario, { color: art.label }]}>{tr('Scenario {n}', { n: index + 1 })}</Text>
        )}
        <Text style={l.sectionTitle}>{heading}</Text>
      </View>
    </View>
  );
}

function LessonBlockView({ block }: { block: LessonBlock }) {
  switch (block.type) {
    case 'list':
      return (
        <View style={{ gap: 10 }}>
          {block.heading && (
            <Text style={block.marker === 'number' ? l.capsHeading : l.blockHeading}>{tr(block.heading)}</Text>
          )}
          <View style={{ gap: block.marker === 'number' ? 14 : 10 }}>
            {block.marker === 'number' && <View style={l.stepLine} />}
            {block.lines.map((line, i) => (
              <View key={line} style={l.listRow}>
                {block.marker === 'number' ? (
                  <View style={[l.numberBox, { transform: [{ rotate: i % 2 ? '7deg' : '-7deg' }] }]}>
                    <Text style={l.numberText}>{i + 1}</Text>
                  </View>
                ) : (
                  <View style={l.marker}>
                    <Image
                      source={asset[block.marker]}
                      style={
                        block.marker === 'check'
                          ? iconSize(15.02, 10.94)
                          : block.marker === 'warning'
                            ? iconSize(15, 14)
                            : iconSize(10, 10)
                      }
                      accessible={false}
                    />
                  </View>
                )}
                <Text style={l.lineText}>{tr(line)}</Text>
              </View>
            ))}
          </View>
        </View>
      );
    case 'note':
      return (
        <View style={l.noteBar}>
          <View style={l.note}>
            <Text style={[l.noteText, !block.lead && l.noteStrong]}>
              {block.lead && <Text style={l.noteStrong}>{tr(block.lead)}</Text>}
              {block.lead ? ': ' : ''}
              {tr(block.text)}
            </Text>
          </View>
        </View>
      );
    case 'important':
      return <ImportantBox label={block.label} text={block.text} />;
    case 'levels':
      return (
        <View style={{ gap: 20 }}>
          {block.items.map((item) => (
            <View key={item.name} style={l.level}>
              <View style={l.levelHead}>
                <Text style={l.blockHeading}>{tr(item.name)}</Text>
                <View style={[l.badge, item.level === 'Low' ? l.badgeLow : l.badgeMedium]}>
                  <Text style={[l.badgeText, { color: item.level === 'Low' ? '#178b72' : '#c28a23' }]}>
                    {tr(item.level)}
                  </Text>
                </View>
              </View>
              <Text style={l.lineText}>{tr(item.text)}</Text>
            </View>
          ))}
        </View>
      );
    case 'actions': {
      const dont = block.tone === 'dont';
      return (
        <View style={{ gap: 12 }}>
          <View style={[l.toneChip, { backgroundColor: dont ? '#fee2e2' : '#d1fae5' }]}>
            <Text style={[l.toneChipText, { color: dont ? '#dc2626' : '#059669' }]}>{tr(block.label)}</Text>
          </View>
          {block.lines.map((line, i) => (
            <View key={line} style={[l.actionBar, { backgroundColor: dont ? '#ef4444' : '#10b981' }]}>
              <View
                style={[
                  l.action,
                  dont
                    ? { backgroundColor: '#fff5f5', borderColor: '#fecbcb' }
                    : { backgroundColor: '#f0fdf4', borderColor: '#a8f3d1' },
                ]}
              >
                <Image
                  source={(dont ? asset.dont : asset.do)[i % 2]}
                  style={doSizes[i % 2]}
                  accessible={false}
                />
                <Text style={l.actionText}>{tr(line)}</Text>
              </View>
            </View>
          ))}
        </View>
      );
    }
    case 'rules':
      return (
        <View style={{ gap: 10 }}>
          {block.lines.map((line, i) => (
            <View key={line} style={l.rule}>
              <Image source={asset.hazard[i % 3]} style={hazardSizes[i % 3]} accessible={false} />
              <Text style={l.ruleText}>{tr(line)}</Text>
            </View>
          ))}
        </View>
      );
    case 'chips':
      return (
        <View style={{ gap: 10 }}>
          <Text style={l.capsHeading}>{tr(block.heading)}</Text>
          <View style={l.chips}>
            {block.lines.map((line) => (
              <View key={line} style={l.chip}>
                <Image source={asset.chipMark} style={iconSize(1.6, 8)} accessible={false} />
                <Text style={l.chipText}>{tr(line)}</Text>
              </View>
            ))}
          </View>
        </View>
      );
  }
}

// Figma 1335:4846: linear-gradient(98.16deg, #fff3f3 12.185%, #fed9d9 96.306%).
// The gradient is drawn in pixels from the measured box, following the CSS angle rule,
// so it covers the whole box at any width.
const importantAngle = (98.16 * Math.PI) / 180;
function ImportantBox({ label, text }: { label: string; text: string }) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const { width: w, height: h } = size;
  const dx = Math.sin(importantAngle),
    dy = -Math.cos(importantAngle);
  const half = (w * Math.abs(dx) + h * Math.abs(dy)) / 2;
  return (
    <View
      style={l.important}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        if (width !== w || height !== h) setSize({ width, height });
      }}
    >
      {w > 0 && (
        <Svg style={StyleSheet.absoluteFill} width={w} height={h} accessible={false}>
          <Defs>
            <LinearGradient
              id="q44Important"
              gradientUnits="userSpaceOnUse"
              x1={w / 2 - dx * half}
              y1={h / 2 - dy * half}
              x2={w / 2 + dx * half}
              y2={h / 2 + dy * half}
            >
              <Stop offset={0.12185} stopColor="#fff3f3" />
              <Stop offset={0.96306} stopColor="#fed9d9" />
            </LinearGradient>
          </Defs>
          <Rect x={0} y={0} width={w} height={h} rx={12} ry={12} fill="url(#q44Important)" />
        </Svg>
      )}
      <View style={l.importantIcon}>
        <Image source={asset.important} style={iconSize(38, 38)} accessible={false} />
      </View>
      <View style={l.importantBody}>
        <Text style={l.importantLabel}>{tr(label)}</Text>
        <Text style={l.importantText}>{tr(text)}</Text>
      </View>
    </View>
  );
}

function SafetyChecklist() {
  const { c } = useLiveData();
  const chosen = (c.values.safetyChecklist || '').split('|');
  const count = checklist.filter(([key]) => chosen.includes(key)).length;
  return (
    <>
      <Text style={[l.capsHeading, { color: '#35abb9' }]}>{tr('BEFORE YOU JOIN')}</Text>
      <View style={[l.card, { gap: 10 }]}>
        <View style={l.sectionHead}>
          <View style={l.count}>
            <Image source={asset.countRing} style={StyleSheet.absoluteFill} accessible={false} />
            <Image source={asset.countInner} style={l.countInner} accessible={false} />
            <Text style={l.countText}>{count}/6</Text>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={l.sectionTitle}>{tr('Safety Checklist')}</Text>
            <Text style={l.subText}>{tr('Tap each item once you are ready.')}</Text>
          </View>
        </View>
        {checklist.map(([key, label], i) => {
          const checked = chosen.includes(key);
          const [icon, size] = checklistIcons[i];
          return (
            <Pressable
              key={key}
              accessibilityRole="checkbox"
              accessibilityState={{ checked }}
              aria-checked={checked}
              onPress={c.binding.actions[key]}
              style={({ pressed }) => [l.checkRow, checked && l.checkRowOn, pressed && l.pressed]}
            >
              <View style={l.checkIcon}>
                <Image source={icon} style={size} accessible={false} />
              </View>
              <Text style={l.checkLabel}>{tr(label)}</Text>
              <View style={[l.checkBox, checked && l.checkBoxOn]}>
                {checked && <Image source={asset.tick} style={iconSize(13, 9)} accessible={false} />}
              </View>
            </Pressable>
          );
        })}
      </View>
    </>
  );
}

function LessonScreen({ index, done, button }: { index: number; done: number; button: ReactNode }) {
  return (
    <View style={{ gap: 20 }}>
      <LessonHero index={index} done={done} />
      <View style={{ gap: 20 }}>
        {backdrops[index].map(([src, w, h, top, left]) => (
          <Image
            key={top}
            source={src}
            pointerEvents="none"
            style={{ position: 'absolute', width: w, height: h, top, left }}
            accessible={false}
          />
        ))}
        {volunteerLessons[index].map((section, i) => (
          <View key={section.title} style={l.card}>
            {section.tag && (
              <View style={l.tag}>
                <Text style={l.tagText}>{tr(section.tag)}</Text>
              </View>
            )}
            <SectionHeader lesson={index} index={i} section={section} />
            {index === 2 && <View style={l.divider} />}
            {section.blocks.map((block, j) => (
              <LessonBlockView key={j} block={block} />
            ))}
          </View>
        ))}
        {index === 2 && <SafetyChecklist />}
      </View>
      {button}
    </View>
  );
}

type StepState = 'done' | 'current' | 'locked';
const stepBadges: Record<StepState, { label: string; bg: string; color: string }> = {
  done: { label: 'Completed', bg: '#ecfdf5', color: '#178b72' },
  current: { label: 'Pending', bg: '#fff3d6', color: '#d97957' },
  locked: { label: 'Locked', bg: '#f3f3f3', color: '#73787d' },
};
const abilities = [
  'Identify and report marine pollution',
  'Support organizing community activities',
  'Safely participate in marine ecosystem protection',
];

// Q-41 (1335:4216) Volunteer Journey: roadmap overview of an approved trainee.
function JourneyOverview() {
  const { c, data } = useLiveData();
  const mine = data.applications.find((a) => a.user_id === c.user?.id);
  const done = Math.max(0, Math.min(3, mine?.lessons || 0)),
    passed = (mine?.quiz_score ?? 0) >= 8,
    approved = mine?.status === 'approved',
    trained = done === 3;
  // The volunteer reads carry no event attendance, so the first event is never shown as done.
  const states: StepState[] = [
    trained ? 'done' : approved ? 'current' : 'locked',
    passed ? 'done' : approved && trained ? 'current' : 'locked',
    passed ? 'current' : 'locked',
  ];
  const finished = states.filter((x) => x === 'done').length;
  const name = data.profile.display_name;
  const tip = !approved
    ? 'Training progress opens after your application is approved.'
    : !trained
      ? 'Complete three lessons and score at least 8/10 on the knowledge test.'
      : passed
        ? 'You passed the knowledge test. Explore events to put your training into practice.'
        : 'Just one more quiz left to get ready for ocean protection activities!';
  const steps = [
    {
      title: 'Complete training',
      body: tr('{done}/3 modules completed', { done }),
      icon: require('../../../assets/figma/mobile/q41-step-training.svg'),
      onPress: () => c.go(lessons[Math.min(done, 2)]),
    },
    {
      title: 'Knowledge test',
      body:
        mine?.quiz_score == null
          ? tr('10-question quiz (Min. score 8/10)')
          : tr('Your score: {score}/10', { score: mine.quiz_score }),
      icon: require('../../../assets/figma/mobile/q41-step-quiz.svg'),
      // Opens the knowledge test once the three lessons are done and the test is not passed yet.
      onPress: approved && trained && !passed ? () => c.setValue('showTrainingQuiz', 'yes') : undefined,
    },
    {
      title: 'First event',
      body: tr('Join field activities with a Mentor'),
      icon: require('../../../assets/figma/mobile/q41-step-event.svg'),
    },
  ];
  const label = !approved
    ? 'View application'
    : !trained
      ? 'Continue training'
      : passed
        ? 'Explore events'
        : 'Start quiz';
  return (
    <>
      <View style={j.hero}>
        <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" accessible={false}>
          <Defs>
            <LinearGradient id="q41Hero" x1="0%" y1="100%" x2="100%" y2="0%">
              <Stop offset="0.17" stopColor="#84d1dd" />
              <Stop offset="0.78" stopColor="#40c1d4" />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#q41Hero)" />
        </Svg>
        <Text style={j.heroTitle}>{name ? tr('Hello, {name}!', { name }) : tr('Hello!')}</Text>
        <View style={j.role}>
          <Text style={j.roleText}>{tr('Trainee Volunteer')}</Text>
        </View>
        <View style={j.tip}>
          <Image
            source={require('../../../assets/figma/mobile/q41-tip-accent.svg')}
            contentFit="fill"
            style={j.tipAccent}
          />
          <View style={j.tipBox}>
            <Text style={j.tipText}>{tr(tip)}</Text>
          </View>
        </View>
        <View
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: 3, now: finished }}
          style={{ gap: 6 }}
        >
          <View style={j.progressRow}>
            <Text style={j.progressText}>{tr('Onboarding progress')}</Text>
            <Text style={j.progressText}>{tr('{count}/3 steps', { count: finished })}</Text>
          </View>
          <View style={j.track}>
            <View style={[j.fill, { width: ((finished / 3) * 100 + '%') as `${number}%` }]} />
          </View>
        </View>
      </View>

      <Text style={j.heading}>{tr('Unlock roadmap')}</Text>
      {steps.map((step, i) => {
        const state = states[i],
          badge = stepBadges[state];
        return (
          <Pressable
            key={step.title}
            accessibilityRole={step.onPress ? 'button' : undefined}
            accessibilityState={{ disabled: state === 'locked' }}
            disabled={!step.onPress}
            onPress={step.onPress}
            style={({ pressed }) => [j.step, state === 'current' && j.stepCurrent, pressed && j.pressed]}
          >
            <Image source={step.icon} contentFit="contain" style={j.stepIcon} accessible={false} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={j.stepTitle}>
                {i + 1}. {tr(step.title)}
              </Text>
              <Text style={j.stepBody}>{step.body}</Text>
            </View>
            <View style={[j.badge, { backgroundColor: badge.bg }]}>
              <Text style={[j.badgeText, { color: badge.color }]}>{tr(badge.label)}</Text>
            </View>
          </Pressable>
        );
      })}

      <Text style={j.heading}>{tr('What will you be able to do?')}</Text>
      <View style={j.abilities}>
        <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" accessible={false}>
          <Defs>
            <LinearGradient id="q41Abilities" x1="0%" y1="60%" x2="100%" y2="40%">
              <Stop offset="0.05" stopColor="#fffffd" />
              <Stop offset="0.9" stopColor="#fffef0" />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#q41Abilities)" />
        </Svg>
        {abilities.map((text, i) => (
          <View key={text} style={j.ability}>
            <View style={j.number}>
              <Text style={j.numberText}>{i + 1}</Text>
            </View>
            <Text style={j.abilityText}>{tr(text)}</Text>
          </View>
        ))}
      </View>

      <Pressable
        accessibilityRole="button"
        style={({ pressed }) => [j.cta, pressed && j.pressed]}
        onPress={!approved ? () => c.go('1335:4104') : c.binding.actions['1335:4326']}
      >
        <Text style={j.ctaText}>{tr(label)}</Text>
      </Pressable>
    </>
  );
}

// Knowledge test inside Q-41 (no Figma frame): one question per page, then the score.
// Grading and saving stay on the server (POST /api/volunteers/training, lesson 3 with answers).
const quizLetters = ['A', 'B', 'C'];
const passMark = 8;
function KnowledgeQuiz() {
  const { c } = useLiveData();
  const [answers, setAnswers] = useState<number[]>([]);
  const [step, setStep] = useState(0);
  const [score, setScore] = useState<number | null>(null);
  const total = volunteerQuiz.length;
  const close = () => c.setValue('showTrainingQuiz', '');
  const retry = () => {
    setAnswers([]);
    setStep(0);
    setScore(null);
  };
  const cta = (label: string, onPress: () => void, disabled = false) => (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [l.cta, disabled && l.ctaDisabled, pressed && l.pressed]}
    >
      <Text style={l.ctaText}>{tr(label)}</Text>
    </Pressable>
  );
  const link = (label: string, onPress: () => void) => (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [l.quizLink, pressed && l.pressed]}>
      <Text style={l.quizLinkText}>{tr(label)}</Text>
    </Pressable>
  );

  if (score != null) {
    const passed = score >= passMark;
    return (
      <View style={{ gap: 20 }}>
        <View style={[l.card, { alignItems: 'center', gap: 12 }]}>
          <Image source={require('../../../assets/figma/mobile/q41-step-quiz.svg')} style={l.quizResultIcon} accessible={false} />
          <View style={[l.quizRing, { borderColor: passed ? '#43c4d6' : '#f2c3ad' }]}>
            <Text style={l.quizScore}>{`${score}/${total}`}</Text>
          </View>
          <View style={[l.toneChip, { backgroundColor: passed ? '#ecfdf5' : '#fff3d6' }]}>
            <Text style={[l.toneChipText, { color: passed ? '#178b72' : '#d97957' }]}>
              {tr(passed ? 'Passed' : 'Not passed yet')}
            </Text>
          </View>
          <Text style={[l.sectionTitle, { textAlign: 'center' }]}>
            {tr(
              passed
                ? 'Great job! You are ready to join your first event.'
                : 'Review the three lessons and try the test again.',
            )}
          </Text>
          <Text style={l.subText}>{tr('Minimum score: 8/10')}</Text>
        </View>
        {passed ? cta('Back to journey', close) : cta('Retry', retry)}
        {!passed && link('Back to journey', close)}
      </View>
    );
  }

  const question = volunteerQuiz[step],
    chosen = answers[step],
    last = step === total - 1,
    answered = answers.filter(Boolean).length;
  const submit = () =>
    c.run(async () => {
      if (answers.length !== total || answers.some((a) => !a)) throw new Error('Trả lời đủ 10 câu.');
      const grade = Number(
        result(await api.post<{ result: number }>('/api/volunteers/training', { lesson: 3, answers }))?.result,
      );
      c.setValue('quizResult', grade + '/10');
      c.refresh('volunteer');
      setScore(grade);
    }, true);
  return (
    <View style={{ gap: 20 }}>
      <View style={l.quizHero}>
        <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" accessible={false}>
          <Defs>
            <LinearGradient id="quizHero" x1="0%" y1="100%" x2="100%" y2="0%">
              <Stop offset="0.17" stopColor="#84d1dd" />
              <Stop offset="0.78" stopColor="#40c1d4" />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#quizHero)" />
        </Svg>
        <Image source={asset.bubble} style={[l.bubble, { right: 28, top: 22 }]} accessible={false} />
        <Image source={asset.bubble} style={[l.bubble, { right: 60, top: 58, opacity: 0.7 }]} accessible={false} />
        <View style={l.lessonChip}>
          <Text style={l.lessonChipText}>{tr('Knowledge test')}</Text>
        </View>
        <Text style={l.heroTitle}>{tr('Question {n}/10', { n: step + 1 })}</Text>
        <View
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: total, now: answered }}
          style={{ marginTop: 14, gap: 8 }}
        >
          <View style={l.heroProgressRow}>
            <Text style={l.heroProgressText}>{tr('Answered')}</Text>
            <Text style={l.heroProgressText}>{`${answered}/${total}`}</Text>
          </View>
          <View style={l.heroTrack}>
            <View style={[l.heroFill, { width: (((step + 1) / total) * 100 + '%') as `${number}%` }]} />
          </View>
        </View>
      </View>

      <View style={l.card}>
        <Text style={l.subText}>{tr('Choose one answer')}</Text>
        <Text style={l.sectionTitle}>{tr(question.question)}</Text>
        <View accessibilityRole="radiogroup" style={{ gap: 10 }}>
          {question.options.map((option, i) => {
            const on = chosen === i + 1;
            return (
              <Pressable
                key={option}
                accessibilityRole="radio"
                accessibilityLabel={tr(option)}
                accessibilityState={{ checked: on }}
                aria-checked={on}
                onPress={() =>
                  setAnswers((a) => {
                    const next = [...a];
                    next[step] = i + 1;
                    return next;
                  })
                }
                style={({ pressed }) => [l.quizOption, on && l.quizOptionOn, pressed && l.pressed]}
              >
                <View style={[l.quizLetter, on && l.quizLetterOn]}>
                  <Text style={[l.quizLetterText, on && { color: '#fff' }]}>{quizLetters[i]}</Text>
                </View>
                <Text style={[l.checkLabel, on && { color: '#065b71' }]}>{tr(option)}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {cta(last ? 'Submit' : 'Next', last ? submit : () => setStep(step + 1), !chosen)}
      {step > 0 && link('Previous', () => setStep(step - 1))}
    </View>
  );
}

export function VolunteerTraining() {
  const { c, data, loading } = useLiveData(),
    v = c.values;
  const mine = data.applications.find((a) => a.user_id === c.user?.id);
  const done = Math.max(0, Math.min(3, mine?.lessons || 0)),
    approved = mine?.status === 'approved';
  const status = c.id === '1335:4104',
    overview = c.id === '1335:4216',
    index = lessons.indexOf(c.id);
  const name = status ? 'Application status' : overview ? 'Volunteer Journey' : headers[index];
  const action = (label: string, onPress: () => void) => (
    <Pressable accessibilityRole="button" style={s.button} onPress={onPress}>
      <Text style={s.buttonText}>{tr(label)}</Text>
    </Pressable>
  );
  const showQuiz = overview && approved && done === 3 && v.showTrainingQuiz === 'yes';
  const back = showQuiz ? () => c.setValue('showTrainingQuiz', '') : c.back;
  return (
    <Frame toolbar={{ title: tr(name), back }} id={c.id} width={393} height={852} background="#fff">
      <FlowSection top={128}>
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
          <KnowledgeQuiz />
        ) : overview ? (
          <JourneyOverview />
        ) : (
          index >= 0 && (
            <LessonScreen
              index={index}
              done={done}
              button={
                <Pressable
                  accessibilityRole="button"
                  style={({ pressed }) => [l.cta, pressed && l.pressed]}
                  onPress={
                    // Saving needs an approved application and no skipped lesson
                    // (private.advance_training); the binding action saves, checks the
                    // safety checklist and opens the next frame. Otherwise only move on.
                    approved && index <= done
                      ? c.binding.actions[['1335:4525', '1335:4734', '1335:5058'][index]]
                      : () =>
                          c.run(async () => {
                            const chosen = (v.safetyChecklist || '').split('|').filter(Boolean);
                            if (index === 2 && chosen.length !== 6)
                              throw new Error('Xác nhận đủ 6 mục an toàn.');
                            c.go(lessons[index + 1] || '1335:4216');
                          })
                  }
                >
                  <Text style={l.ctaText}>{tr(index === 2 ? 'Complete Training' : 'Continue Lesson')}</Text>
                </Pressable>
              }
            />
          )
        )}
      </FlowSection>
    </Frame>
  );
}
const s = StyleSheet.create({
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

// Q-41 styles, kept apart from the shared `s` sheet used by the other branches.
const j = StyleSheet.create({
  hero: {
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#40c1d4',
    paddingHorizontal: 21,
    paddingTop: 18,
    paddingBottom: 24,
    gap: 10,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  heroTitle: { fontFamily: 'AfacadFlux_700Bold', fontSize: 20, lineHeight: 24, color: '#fff' },
  role: {
    alignSelf: 'flex-start',
    minHeight: 24,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#ffffffba',
    backgroundColor: '#ffffff99',
  },
  roleText: { fontFamily: 'AfacadFlux_400Regular', fontSize: 12, lineHeight: 16, color: '#065b71' },
  tip: { minHeight: 51, flexDirection: 'row' },
  tipAccent: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 18 },
  tipBox: {
    flex: 1,
    marginLeft: 7,
    justifyContent: 'center',
    paddingVertical: 9,
    paddingLeft: 9,
    paddingRight: 12,
    borderRadius: 12,
    backgroundColor: '#ffffffc2',
  },
  tipText: { fontFamily: 'AfacadFlux_400Regular', fontSize: 13, lineHeight: 16, color: '#065b71' },
  progressRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  progressText: { fontFamily: 'AfacadFlux_700Bold', fontSize: 13, lineHeight: 16, color: '#fff' },
  track: { height: 7, borderRadius: 10, backgroundColor: '#edfbff', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 10, backgroundColor: '#43c4d6' },
  heading: {
    fontFamily: 'AfacadFlux_700Bold',
    fontSize: 17,
    lineHeight: 23,
    color: '#000000bf',
    marginTop: 4,
  },
  step: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
    paddingLeft: 22,
    paddingRight: 21,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 0.4,
    borderColor: '#00000033',
    backgroundColor: '#fff',
  },
  stepCurrent: {
    borderWidth: 1,
    borderColor: '#3cacc9',
    shadowColor: '#3cacc9',
    shadowOpacity: 0.25,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 0 },
    elevation: 2,
  },
  stepIcon: { width: 39, height: 39 },
  stepTitle: { fontFamily: 'AfacadFlux_700Bold', fontSize: 17, lineHeight: 22, color: '#000000bf' },
  stepBody: { fontFamily: 'AfacadFlux_400Regular', fontSize: 13, lineHeight: 18, color: '#73787d' },
  badge: {
    alignSelf: 'flex-start',
    minWidth: 73,
    minHeight: 21,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    borderRadius: 10,
  },
  badgeText: { fontFamily: 'AfacadFlux_700Bold', fontSize: 12, lineHeight: 16 },
  abilities: {
    gap: 8,
    paddingHorizontal: 21,
    paddingVertical: 21,
    borderRadius: 12,
    borderWidth: 0.4,
    borderColor: '#00000033',
    overflow: 'hidden',
    backgroundColor: '#fffef6',
  },
  ability: { flexDirection: 'row', alignItems: 'center', gap: 23 },
  number: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#40c1d4',
  },
  numberText: { fontFamily: 'AfacadFlux_700Bold', fontSize: 15, lineHeight: 20, color: '#fff' },
  abilityText: {
    flex: 1,
    fontFamily: 'AfacadFlux_400Regular',
    fontSize: 15,
    lineHeight: 19,
    color: '#000000bf',
  },
  cta: {
    minHeight: 60,
    marginTop: 4,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: 24,
    backgroundColor: '#43c4d6',
  },
  ctaText: { fontFamily: 'AfacadFlux_700Bold', fontSize: 17, lineHeight: 22, color: '#fff' },
  pressed: { opacity: 0.85 },
});

// Q-42 / Q-43 / Q-44 lesson styles.
const cardShadow = {
  shadowColor: '#000',
  shadowOpacity: 0.1,
  shadowRadius: 4,
  shadowOffset: { width: 0, height: 4 },
  elevation: 3,
};
const l = StyleSheet.create({
  heroWrap: { borderRadius: 24, overflow: 'hidden' },
  hero: { paddingHorizontal: 21, paddingTop: 21, paddingBottom: 18, overflow: 'hidden' },
  bubble: { position: 'absolute', width: 15, height: 14 },
  lessonChip: {
    alignSelf: 'flex-start',
    minHeight: 30,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: '#fff',
  },
  lessonChipText: { fontFamily: 'AfacadFlux_700Bold', fontSize: 12, lineHeight: 16, color: '#43c4d6' },
  heroTitle: { marginTop: 14, fontFamily: 'AfacadFlux_700Bold', fontSize: 20, lineHeight: 24, color: '#fff' },
  heroBody: {
    marginTop: 4,
    maxWidth: 205,
    fontFamily: 'AfacadFlux_700Bold',
    fontSize: 13,
    lineHeight: 15,
    color: '#ffffffcc',
  },
  heroProgress: { marginTop: 'auto', paddingTop: 14, width: 172, gap: 8 },
  heroProgressRow: { flexDirection: 'row', justifyContent: 'space-between' },
  heroProgressText: { fontFamily: 'AfacadFlux_700Bold', fontSize: 13, lineHeight: 16, color: '#ffffffcc' },
  heroTrack: { height: 7, borderRadius: 10, backgroundColor: '#ffffff66' },
  heroFill: { height: '100%', borderRadius: 10, backgroundColor: '#fff' },
  progressDot: { position: 'absolute', left: 124, top: -1, width: 11, height: 9 },
  card: {
    gap: 16,
    padding: 21,
    borderRadius: 24,
    borderWidth: 0.4,
    borderColor: '#00000033',
    backgroundColor: '#fff',
    ...cardShadow,
  },
  tag: {
    alignSelf: 'flex-start',
    minHeight: 30,
    justifyContent: 'center',
    paddingHorizontal: 22,
    borderRadius: 12,
    backgroundColor: '#ebf8ff',
  },
  tagText: { fontFamily: 'AfacadFlux_700Bold', fontSize: 13, lineHeight: 17, color: '#3182d7' },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: 22 },
  sectionIcon: { width: 50, height: 50 },
  sectionIconBox: { borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  scenario: { fontFamily: 'AfacadFlux_700Bold', fontSize: 15, lineHeight: 20 },
  sectionTitle: { fontFamily: 'AfacadFlux_700Bold', fontSize: 17, lineHeight: 22, color: '#000000bf' },
  divider: { height: 1, backgroundColor: '#e2e8f0' },
  blockHeading: { fontFamily: 'AfacadFlux_700Bold', fontSize: 15, lineHeight: 20, color: '#555f71' },
  capsHeading: { fontFamily: 'AfacadFlux_700Bold', fontSize: 15, lineHeight: 20, color: '#4a5568' },
  listRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 16 },
  marker: { width: 15, minHeight: 20, alignItems: 'center', justifyContent: 'center' },
  lineText: { flex: 1, fontFamily: 'AfacadFlux_400Regular', fontSize: 15, lineHeight: 20, color: '#718096' },
  stepLine: { position: 'absolute', left: 13, top: 14, bottom: 14, width: 1, backgroundColor: '#80a1cd' },
  numberBox: {
    width: 24,
    height: 24,
    marginLeft: 1,
    marginRight: 6,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 5,
    borderWidth: 1,
    borderColor: '#35b3d2',
    backgroundColor: '#fff',
  },
  numberText: { fontFamily: 'AfacadFlux_700Bold', fontSize: 13, lineHeight: 18, color: '#35abb9' },
  noteBar: { borderRadius: 12, backgroundColor: '#2b6cb0' },
  note: {
    marginLeft: 6,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderTopRightRadius: 12,
    borderBottomRightRadius: 12,
    borderTopLeftRadius: 12,
    borderBottomLeftRadius: 12,
    backgroundColor: '#ebf8ff',
  },
  noteText: { fontFamily: 'AfacadFlux_400Regular', fontSize: 15, lineHeight: 20, color: '#2c5282' },
  noteStrong: { fontFamily: 'AfacadFlux_700Bold' },
  // Figma box 309×112: icon at 14/18, text starts 66 from the left, text width 221.
  important: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
    paddingTop: 18,
    paddingBottom: 17,
    paddingLeft: 14,
    paddingRight: 22,
    overflow: 'hidden',
    borderRadius: 12,
    backgroundColor: '#fff3f3',
  },
  importantIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    overflow: 'hidden',
    backgroundColor: '#fff',
  },
  importantBody: { flex: 1, gap: 1 },
  importantLabel: { fontFamily: 'AfacadFlux_500Medium', fontSize: 15, lineHeight: 20, color: '#852c2c' },
  importantText: { fontFamily: 'AfacadFlux_700Bold', fontSize: 15, lineHeight: 19, color: '#852c2c' },
  level: {
    gap: 4,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 0.4,
    borderColor: '#0186a840',
    backgroundColor: '#f8fafc',
  },
  levelHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  badge: { minWidth: 64, minHeight: 21, alignItems: 'center', justifyContent: 'center', borderRadius: 10, paddingHorizontal: 8 },
  badgeLow: { backgroundColor: '#ecfdf5' },
  badgeMedium: { backgroundColor: '#fffff0' },
  badgeText: { fontFamily: 'AfacadFlux_700Bold', fontSize: 12, lineHeight: 16 },
  toneChip: {
    alignSelf: 'flex-start',
    minWidth: 58,
    minHeight: 23,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: 10,
  },
  toneChipText: { fontFamily: 'AfacadFlux_700Bold', fontSize: 12, lineHeight: 16 },
  actionBar: { borderRadius: 12 },
  action: {
    marginLeft: 6,
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
    paddingLeft: 13,
    paddingRight: 16,
    borderRadius: 12,
    borderWidth: 0.5,
  },
  actionText: { flex: 1, fontFamily: 'AfacadFlux_400Regular', fontSize: 15, lineHeight: 20, color: '#363535d9' },
  rule: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
    paddingLeft: 19,
    paddingRight: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#edf2f7',
    backgroundColor: '#f7f9fb',
  },
  ruleText: { flex: 1, fontFamily: 'AfacadFlux_500Medium', fontSize: 15, lineHeight: 20, color: '#4b5669' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  chip: {
    minHeight: 30,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 13,
    borderRadius: 12,
    backgroundColor: '#fefcbf',
  },
  chipText: { fontFamily: 'AfacadFlux_700Bold', fontSize: 13, lineHeight: 18, color: '#744210' },
  count: { width: 58, height: 58, alignItems: 'center', justifyContent: 'center' },
  countInner: { position: 'absolute', left: 7, top: 7, width: 44, height: 44 },
  countText: { fontFamily: 'AfacadFlux_700Bold', fontSize: 15, lineHeight: 18, color: '#3daebc' },
  subText: { fontFamily: 'AfacadFlux_400Regular', fontSize: 13, lineHeight: 18, color: '#738298' },
  checkRow: {
    minHeight: 57,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 10,
    paddingHorizontal: 11,
    borderRadius: 12,
    borderWidth: 0.8,
    borderColor: '#edf2f7',
    backgroundColor: '#f8fafc',
  },
  checkRowOn: { borderColor: '#98e0e6', backgroundColor: '#e4f8fb' },
  checkIcon: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 6,
    borderWidth: 0.8,
    borderColor: '#edf2f7',
    backgroundColor: '#fff',
  },
  checkLabel: { flex: 1, fontFamily: 'AfacadFlux_400Regular', fontSize: 15, lineHeight: 20, color: '#2d3748' },
  checkBox: {
    width: 23,
    height: 23,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: '#cbd5e0',
    backgroundColor: '#fff',
  },
  checkBoxOn: { borderWidth: 0, backgroundColor: '#38a169' },
  cta: {
    minHeight: 60,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: 24,
    backgroundColor: '#43c4d6',
  },
  ctaText: { fontFamily: 'AfacadFlux_700Bold', fontSize: 17, lineHeight: 22, color: '#fff' },
  // Knowledge test (no Figma frame), built from the lesson tokens above.
  quizHero: {
    minHeight: 150,
    paddingHorizontal: 21,
    paddingTop: 21,
    paddingBottom: 20,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#40c1d4',
  },
  quizOption: {
    minHeight: 57,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#edf2f7',
    backgroundColor: '#f8fafc',
  },
  quizOptionOn: { borderWidth: 1.5, borderColor: '#43c4d6', backgroundColor: '#e4f8fb' },
  quizLetter: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#cbd5e0',
    backgroundColor: '#fff',
  },
  quizLetterOn: { borderColor: '#43c4d6', backgroundColor: '#43c4d6' },
  quizLetterText: { fontFamily: 'AfacadFlux_700Bold', fontSize: 13, lineHeight: 18, color: '#4a5568' },
  ctaDisabled: { opacity: 0.45 },
  quizLink: { minHeight: 44, alignItems: 'center', justifyContent: 'center', marginTop: -8 },
  quizLinkText: { fontFamily: 'AfacadFlux_700Bold', fontSize: 15, lineHeight: 20, color: '#35abb9' },
  quizResultIcon: { width: 39, height: 39 },
  quizRing: {
    width: 116,
    height: 116,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 58,
    borderWidth: 8,
    backgroundColor: '#fff',
  },
  quizScore: { fontFamily: 'AfacadFlux_700Bold', fontSize: 28, lineHeight: 34, color: '#065b71' },
  pressed: { opacity: 0.85 },
});
