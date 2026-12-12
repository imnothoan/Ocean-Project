import { tr } from '../../i18n/messages';
import { useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Image } from 'expo-image';
import qrcode from 'qrcode-generator';
import { SmallButton, styles, useLiveData } from './live';
import { shareText } from './share';

export function CodeDialog() {
  const { c } = useLiveData();
  const key = 'code:' + c.values.eventId,
    code = c.values[key];
  const [copied, setCopied] = useState(false);
  const source = useMemo(() => {
    if (!code) return '';
    const qr = qrcode(0, 'M');
    qr.addData(code);
    qr.make();
    return qr.createDataURL(6, 24);
  }, [code]);
  return (
    <Modal
      transparent
      visible={!!code && c.values.codeOpen === 'yes'}
      onRequestClose={() => c.setValue('codeOpen', '')}
    >
      <View style={{ flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#0006' }}>
        <View
          style={[
            styles.row,
            { alignItems: 'center', alignSelf: 'center', width: '100%', maxWidth: 350 },
          ]}
        >
          <Text style={styles.title}>{tr('Event check-in code')}</Text>
          {!!source && (
            <Image
              source={{ uri: source }}
              accessibilityLabel={tr('Event check-in QR')}
              style={{ width: 208, height: 208 }}
              contentFit="contain"
            />
          )}
          <Text selectable style={styles.body}>
            {code}
          </Text>
          <View style={styles.actions}>
            <SmallButton
              label={copied ? tr('Copied') : tr('Share code')}
              onPress={() => c.run(async () => setCopied((await shareText(code)) === 'copied'))}
            />
            <SmallButton label={tr('Close')} onPress={() => c.setValue('codeOpen', '')} />
          </View>
        </View>
      </View>
    </Modal>
  );
}
export function CheckInScanner() {
  const { c } = useLiveData();
  const [permission, request] = useCameraPermissions();
  const [scan, setScan] = useState(false);
  const [message, setMessage] = useState('');
  return (
    <View style={scanner.panel}>
      {scan && permission?.granted ? (
        <>
          <CameraView
            style={{ width: '100%', height: 216 }}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onMountError={() => {
              setScan(false);
              setMessage('Camera unavailable. Enter the code below.');
            }}
            onBarcodeScanned={({ data }) => {
              setScan(false);
              const code = data.trim();
              if (/^[0-9a-f-]{36}$/i.test(code)) {
                c.setValue('checkinCode', code);
                setMessage('Code scanned. Tap Submit to check in.');
              } else setMessage('Scan the QR shown by the organizer.');
            }}
          />
          <Pressable
            accessibilityRole="button"
            onPress={() => setScan(false)}
            style={scanner.manual}
          >
            <Text style={[styles.title, scanner.label]}>{tr('Enter code manually')}</Text>
          </Pressable>
        </>
      ) : (
        <>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={tr('Scan event QR')}
            style={({ pressed }) => [scanner.scan, pressed && scanner.pressed]}
            onPress={() =>
              c.run(async () => {
                const allowed = permission?.granted || (await request()).granted;
                setScan(!!allowed);
                setMessage(
                  allowed ? '' : 'Camera access is off. Enter the organizer’s code below.',
                );
              })
            }
          >
            <Svg width={48} height={48} viewBox="0 0 32 32" accessible={false}>
              <Path
                d="M3 10V3h7m12 0h7v7M3 22v7h7m12 0h7v-7"
                stroke="#0a7183"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
              <Path
                d="M8 8h6v6H8zM18 8h6v6h-6zM8 18h6v6H8zM18 18h3v3h-3zM21 21h3v3h-3z"
                fill="#0a5366"
              />
            </Svg>
            <Text style={[styles.title, scanner.label]}>{tr('Scan event QR')}</Text>
          </Pressable>
          {!!message && (
            <Text accessibilityLiveRegion="polite" style={[styles.body, scanner.message]}>
              {tr(message)}
            </Text>
          )}
        </>
      )}
    </View>
  );
}

const scanner = StyleSheet.create({
  panel: { backgroundColor: '#e6f6f7', borderRadius: 18, overflow: 'hidden', marginVertical: 8 },
  scan: { minHeight: 136, justifyContent: 'center', alignItems: 'center', gap: 10, padding: 14 },
  manual: { minHeight: 48, justifyContent: 'center', padding: 8 },
  pressed: { backgroundColor: '#c4eef2' },
  label: { color: '#075e74', textAlign: 'center' },
  message: { textAlign: 'center', paddingHorizontal: 12, paddingBottom: 14 },
});
