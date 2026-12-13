import { useState } from 'react';
import * as Clipboard from 'expo-clipboard';
import { Image } from 'expo-image';
import { View, Text, Pressable } from 'react-native';
import { tr, uiLocale } from '../../../i18n/messages';
import { Frame } from '../components';
import { FlowSection, useLiveData } from '../live';
import { Primary, k } from '../CommunityKit';
import { foam, v } from '../CitizenKit';
import { SlidingSheet } from '../SlidingSheet';

// High Fidelity 2.0 · 7850:1183
export function Frame17UiRedeemRewardScreen() {
  const { c, data, loading } = useLiveData();
  const [confirm, setConfirm] = useState(false);
  const [copied, setCopied] = useState(false);
  // Match the one-per-week rule enforced by claim_class_reward on the server.
  const latest = data.claims.reduce<(typeof data.claims)[number] | undefined>(
    (found, item) =>
      !found || Date.parse(item.claimed_at) > Date.parse(found.claimed_at) ? item : found,
    undefined,
  );
  const availableAt = latest ? Date.parse(latest.claimed_at) + 7 * 86400000 : 0;
  const waiting = availableAt > Date.now();
  const canClaim = !!c.user && data.points >= 300 && !loading && !waiting;
  const code = c.values.rewardCode;
  const points = (n: number) => tr('{points} pts', { points: n.toLocaleString(uiLocale()) });
  return (
    <Frame
      toolbar={{ title: 'Redeem reward', backId: '670:4695' }}
      id="670:4692"
      width={393}
      height={852}
      background="white"
      bottomControls={
        <View style={v.dock}>
          {code ? (
            <Primary
              label={tr('Done')}
              press={() => {
                c.setValue('rewardCode', '');
                c.back();
              }}
            />
          ) : waiting && latest ? (
            <Primary label={tr('Show claim code')} press={() => c.setValue('rewardCode', latest.id)} />
          ) : canClaim ? (
            <Primary id="670:4737" label={tr('Redeem for 300 pts')} press={() => setConfirm(true)} />
          ) : (
            <Primary
              disabled={loading}
              label={tr(loading ? 'Loading…' : 'See how to earn points')}
              press={() => c.go('670:5000')}
            />
          )}
        </View>
      }
    >
      <FlowSection top={132}>
        <View style={[k.center, { backgroundColor: foam, borderRadius: 20, height: 198 }]}>
          <Image
            accessible={false}
            source={require('../../../../assets/figma/mobile/17224.png')}
            contentFit="contain"
            style={{ backgroundColor: 'white', width: 165, height: 170, borderRadius: 16 }}
          />
        </View>
        <Text style={[v.title, { marginTop: 10 }]}>{tr('Team water refill')}</Text>
        <Text style={v.body}>
          {tr('A classroom reward for the team to refill bottles at the meeting point.')}
        </Text>
        {code ? (
          <View style={{ gap: 10, paddingVertical: 18 }}>
            <Text style={v.sub}>{tr('Claim code')}</Text>
            <Text accessibilityLiveRegion="polite" selectable testID="reward-code" style={v.title}>
              {code}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() =>
                c.run(async () => {
                  if (!(await Clipboard.setStringAsync(code)))
                    throw new Error(tr('Select and copy the code above.'));
                  setCopied(true);
                })
              }
              style={[k.action, v.outline]}
            >
              <Text accessibilityLiveRegion="polite" style={k.link}>
                {tr(copied ? 'Code copied' : 'Copy code')}
              </Text>
            </Pressable>
            <Text style={k.text}>{tr('You can find this code again in Points history.')}</Text>
          </View>
        ) : (
          <>
            {waiting && (
              <Text style={k.link}>
                {tr('One reward every seven days. Next available {date}.', {
                  date: new Date(availableAt).toLocaleString(uiLocale(), {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  }),
                })}
              </Text>
            )}
            <Text style={[v.sub, { marginTop: 22 }]}>{tr('Reward details')}</Text>
            {[
              [tr('Your balance'), points(data.points)],
              [tr('Class reward'), '−' + points(300)],
              data.points >= 300
                ? [tr('After redeeming'), points(data.points - 300)]
                : [tr('Still needed'), points(300 - data.points)],
            ].map(([label, value]) => (
              <View key={label} style={[k.row, k.line, { paddingVertical: 12 }]}>
                <Text style={[k.text, k.grow]}>{label}</Text>
                <Text style={k.strong}>{loading ? '…' : value}</Text>
              </View>
            ))}
            <Text style={[k.meta, { marginTop: 12 }]}>
              {tr('Redeeming points keeps your XP and level intact.')}
            </Text>
          </>
        )}
        {confirm && (
          <SlidingSheet
            edge="bottom"
            title={tr('Redeem for 300 pts')}
            id="confirm-reward"
            onClose={() => setConfirm(false)}
          >
            {(dismiss) => (
              <>
                <Text style={k.text}>
                  {tr('One reward every seven days. Redeeming points keeps your XP and level intact.')}
                </Text>
                <Primary
                  id="redeem-confirm"
                  disabled={!canClaim}
                  label={tr('Redeem')}
                  press={() => dismiss(c.binding.actions['670:4737'])}
                />
                <Pressable accessibilityRole="button" style={k.action} onPress={() => dismiss()}>
                  <Text style={k.link}>{tr('Cancel')}</Text>
                </Pressable>
              </>
            )}
          </SlidingSheet>
        )}
      </FlowSection>
    </Frame>
  );
}
