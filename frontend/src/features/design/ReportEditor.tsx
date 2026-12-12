import { useState } from 'react';
import { Image } from 'expo-image';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { randomUUID } from 'expo-crypto';
import { tr } from '../../i18n/messages';
import { api } from '../../lib/api';
import { storage } from '../../lib/storage';
import { updateOwnReport, type OceanReport } from '../../lib/services';
import { Frame } from './components';
import { FlowSection, SmallButton, styles, useLiveData } from './live';
import { useDesignTypeface } from './DesignFonts';
import { StatusBadge } from './ReportStatus';
import { ReportEvidence } from './ReportEvidence';
import { fileBytes, pickPhoto, type Photo } from './media';
import { result } from './workflow';

const levels = ['Low', 'Moderate', 'High', 'Critical'] as const;
const wasteTypes = [
  'Plastic',
  'Fishing gear',
  'Oil / chemical',
  'Glass',
  'Metal',
  'Mixed',
  'Other',
];

async function saveUpdate(report: OceanReport, note: string, photo?: Photo) {
  const bucket = storage.from('report-evidence');
  let path: string | null = null;
  if (photo) {
    const bytes = await fileBytes(photo.uri);
    if (!bytes.byteLength || bytes.byteLength > 10485760)
      throw new Error('Chọn ảnh nhỏ hơn 10 MB.');
    path = report.owner_id + '/' + report.id + '/' + randomUUID() + '.' + photo.mime.split('/')[1];
    result(await bucket.upload(path, bytes, { contentType: photo.mime }));
  }
  const inserted = await api.post('/api/reports/' + report.id + '/followups', {
    note,
    evidence_path: path,
  });
  if (inserted.error && path) result(await bucket.remove([path]));
  result(inserted);
}

function Draft({ report, update }: { report: OceanReport; update: boolean }) {
  const { c } = useLiveData();
  const [notes, setNotes] = useState(update ? '' : (report.details?.observation ?? report.title));
  const [severity, setSeverity] = useState(report.details?.severity ?? '');
  const [waste, setWaste] = useState(() =>
    (report.details?.waste ?? '').split('|').filter(Boolean),
  );
  const [photo, setPhoto] = useState<Photo>();
  const [focused, setFocused] = useState(false);
  const max = update ? 1000 : 300;
  const clean = notes.trim();
  const eligible = update ? Boolean(clean || photo) : clean.length >= 3;
  const allowed = eligible && notes.length <= max;
  const changed =
    notes !== (report.details?.observation ?? report.title) ||
    severity !== (report.details?.severity ?? '') ||
    waste.join('|') !== (report.details?.waste ?? '');
  const images = report.report_evidence ?? [];
  const editable = report.status === 'submitted';
  const regular = useDesignTypeface('Inter_400Regular');
  const bold = useDesignTypeface('Inter_700Bold');
  const fieldLabel = tr(update ? 'Write an update' : 'Report notes');
  function choose() {
    Keyboard.dismiss();
    c.run(async () => {
      const selected = await pickPhoto(false);
      if (selected) setPhoto(selected);
    }, true);
  }
  function save() {
    if (!allowed) return;
    Keyboard.dismiss();
    c.run(async () => {
      if (update) await saveUpdate(report, clean, photo);
      else {
        if (!editable) throw new Error('Chỉ sửa được báo cáo của em trước khi xét duyệt.');
        const details = { ...report.details, observation: clean };
        if (report.category !== 'animal')
          Object.assign(details, { severity, waste: waste.join('|') });
        result(
          await updateOwnReport(report.id, {
            title: report.category === 'animal' ? report.title : clean,
            location: report.location,
            details,
          }),
        );
      }
      c.refresh();
      c.go('1249:216');
    }, true);
  }
  return (
    <>
      <View style={s.summary}>
        <StatusBadge status={report.status} />
        <Text style={styles.title}>{report.title}</Text>
        <Text selectable style={[s.meta, bold]}>
          {tr('Report ID')} · {report.id.slice(0, 8).toUpperCase()}
        </Text>
        <Text style={styles.body}>
          {tr(
            update
              ? 'Share new photos or updates to this report.'
              : 'Update details before verification.',
          )}
        </Text>
      </View>
      {update ? (
        <>
          <View style={s.pair}>
            {!!images.length && (
              <View style={s.column}>
                <Text style={styles.title}>{tr('Original report')}</Text>
                <View style={s.photo}>
                  <ReportEvidence path={images[0].storage_path} />
                </View>
              </View>
            )}
            <View style={s.column}>
              <Text style={styles.title}>{tr('Photo update')}</Text>
              <Pressable
                testID="1253:456"
                accessibilityRole="button"
                accessibilityLabel={tr(photo ? 'Change photo' : 'Add photo')}
                style={s.photo}
                onPress={choose}
              >
                {photo ? (
                  <Image
                    source={{ uri: photo.uri }}
                    testID="update-preview"
                    contentFit="cover"
                    style={StyleSheet.absoluteFill}
                  />
                ) : (
                  <Text style={s.link}>＋ {tr('Add photo')}</Text>
                )}
              </Pressable>
            </View>
          </View>
          {!!photo && (
            <View style={styles.actions}>
              <Pressable accessibilityRole="button" onPress={choose} style={s.action}>
                <Text style={s.link}>{tr('Change photo')}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => setPhoto(undefined)}
                style={s.action}
              >
                <Text style={s.remove}>{tr('Remove selected photo')}</Text>
              </Pressable>
            </View>
          )}
        </>
      ) : (
        report.category !== 'animal' && (
          <>
            <Text style={styles.heading}>{tr('Severity')}</Text>
            <View style={styles.actions}>
              {levels.map((level, i) => (
                <Pressable
                  key={level}
                  testID={'1253:' + (361 + i * 2)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: severity === level }}
                  aria-checked={severity === level}
                  onPress={() => setSeverity(level)}
                  style={[s.choice, severity === level && s.chosen]}
                >
                  <Text style={[s.link, severity === level && s.on]}>{tr(level)}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.heading}>{tr('Waste type')}</Text>
            <View testID="1253:370" style={styles.actions}>
              {[
                ...new Set([
                  ...wasteTypes,
                  ...(report.details?.waste ?? '').split('|').filter(Boolean),
                ]),
              ].map((kind) => {
                const selected = waste.includes(kind);
                return (
                  <Pressable
                    key={kind}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: selected }}
                    aria-checked={selected}
                    style={[s.choice, selected && s.chosen]}
                    onPress={() =>
                      setWaste(selected ? waste.filter((item) => item !== kind) : [...waste, kind])
                    }
                  >
                    <Text style={[s.link, selected && s.on]}>
                      {wasteTypes.includes(kind) ? tr(kind) : kind}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        )
      )}
      <View style={[styles.actions, { justifyContent: 'space-between' }]}>
        <Text style={styles.heading}>{fieldLabel}</Text>
        {focused && (
          <Pressable accessibilityRole="button" onPress={Keyboard.dismiss} style={s.action}>
            <Text style={s.link}>{tr('Done')}</Text>
          </Pressable>
        )}
      </View>
      <TextInput
        testID={update ? '1253:459' : '1253:373'}
        accessibilityLabel={fieldLabel}
        multiline
        placeholder={update ? tr('Optional') : fieldLabel}
        placeholderTextColor="#526c78"
        value={notes}
        onChangeText={setNotes}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        maxLength={max}
        style={[s.notes, regular, focused && { borderColor: '#00738a' }]}
      />
      <Text style={s.counter}>
        {notes.length} / {max}
      </Text>
      {!update && images.length > 0 && (
        <View style={s.pair}>
          {images.map((item) => (
            <View key={item.storage_path} style={[s.column, s.photo]}>
              <ReportEvidence path={item.storage_path} />
            </View>
          ))}
        </View>
      )}
      {!allowed && (
        <Text accessibilityLiveRegion="polite" style={styles.body}>
          {tr(update ? 'Add a photo or write a note.' : 'Use 3–300 characters for your notes.')}
        </Text>
      )}
      <Pressable
        accessibilityRole="button"
        testID={update ? '1253:460' : '1253:384'}
        disabled={!allowed}
        accessibilityState={{ disabled: !allowed }}
        onPress={save}
        style={[s.save, !allowed && s.disabled]}
      >
        <Text style={s.saveText}>{tr(update ? 'Send update' : 'Save changes')}</Text>
      </Pressable>
      {!update && !changed && (
        <Pressable
          testID="1253:383"
          accessibilityRole="button"
          onPress={() => c.go('1253:427')}
          style={s.action}
        >
          <Text style={s.link}>{tr('Add follow-up evidence')}</Text>
        </Pressable>
      )}
    </>
  );
}

export function ReportEditor({ update = false }: { update?: boolean }) {
  const { c, data, loading } = useLiveData();
  const report = data.reports.find(
    (row) => row.owner_id === c.user?.id && row.id === c.values.reportId,
  );
  return (
    <Frame
      toolbar={{
        title: update ? 'Follow-up' : 'Edit Report',
        backId: update ? '1253:465' : '1253:389',
      }}
      id={update ? '1253:427' : '1253:343'}
      width={393}
      height={852}
      background="#fff"
    >
      <FlowSection top={128}>
        {report && (update || report.status === 'submitted') ? (
          <Draft key={report.id} report={report} update={update} />
        ) : (
          <>
            <Text style={styles.body}>
              {tr(
                loading
                  ? 'Loading report…'
                  : report
                    ? 'You can edit your report until a reviewer starts checking it.'
                    : 'Report unavailable.',
              )}
            </Text>
            <SmallButton label={tr('My reports')} onPress={() => c.go('230:1379')} />
          </>
        )}
      </FlowSection>
    </Frame>
  );
}
const s = StyleSheet.create({
  summary: { gap: 8, padding: 15, backgroundColor: '#eef8fb', borderRadius: 18 },
  meta: { fontFamily: 'Inter_700Bold', fontSize: 13, color: '#345566' },
  choice: {
    backgroundColor: '#eaf4f7',
    borderRadius: 22,
    paddingHorizontal: 15,
    paddingVertical: 8,
    minHeight: 44,
    justifyContent: 'center',
    maxWidth: '100%',
  },
  chosen: { backgroundColor: '#006e84' },
  on: { color: '#fff' },
  pair: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, alignItems: 'flex-end', marginTop: 8 },
  column: { flex: 1, minWidth: 110, gap: 8 },
  photo: {
    minHeight: 128,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#edfafc',
    borderWidth: 1,
    borderColor: '#bcdae2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  action: { minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  link: { fontFamily: 'AfacadFlux_700Bold', fontSize: 17, color: '#006981', textAlign: 'center' },
  remove: { fontFamily: 'AfacadFlux_600SemiBold', fontSize: 17, color: '#992d43' },
  notes: {
    borderWidth: 1,
    borderRadius: 14,
    borderColor: '#b7cfd8',
    padding: 14,
    color: '#143341',
    minHeight: 116,
    textAlignVertical: 'top',
    fontFamily: 'Inter_400Regular',
    fontSize: 16,
    lineHeight: 23,
  },
  counter: { ...styles.body, alignSelf: 'flex-end' },
  save: {
    minHeight: 48,
    borderRadius: 20,
    padding: 10,
    backgroundColor: '#006e84',
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: { backgroundColor: '#5e757d' },
  saveText: { fontFamily: 'AfacadFlux_700Bold', fontSize: 18, color: '#fff' },
});
