import { edition, tr, uiLocale } from '../../i18n/messages';
import { useState } from "react";
import { Image } from "expo-image";
import {
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { DetailPage as CampaignPage } from "./DetailPage";
import { styles, useLiveData } from "./live";
import { communityPhoto } from "./communityPhotos";
import {
  campaignTitle,
  savedCampaignTitle,
  money,
  newPledge,
  pledgeAmount,
  pledgeName,
  pledgeStatus,
  selectedPledge,
  type Pledge,
} from "./donations";
import { exportReport } from "./reportFiles";
import { shareText } from "./share";

function Button({
  label,
  onPress,
  secondary,
  id,
}: {
  label: string;
  onPress: () => void;
  secondary?: boolean;
  id?: string;
}) {
  return (
    <Pressable
      testID={id}
      accessibilityRole="button"
      onPress={onPress}
      style={[s.button, secondary && s.secondary]}
    >
      <Text style={[s.buttonText, secondary && s.secondaryText]}>{label}</Text>
    </Pressable>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <View style={s.line}>
      <Text style={styles.body}>{label}</Text>
      <Text selectable style={s.value}>
        {value}
      </Text>
    </View>
  );
}

function localDate(value: string) {
  const d = new Date(value);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}

function acknowledgment(p: Pledge, campaign: string) {
  return [
    tr(pledgeStatus(p.status)),
    campaign,
    money(Number(p.amount)),
    p.donor_name,
    new Date(p.created_at).toLocaleDateString(uiLocale()),
    tr("Reference") + " " + p.id,
  ].join(" · ");
}

export function CampaignDetail() {
  const { c, data } = useLiveData();
  const campaign = data.campaigns.find((a) => a.id === c.values.campaignId);
  if (!campaign) return null;
  const photo = communityPhoto(campaign.image_key);
  const cover =
    photo?.source ?? (campaign.cover_url ? { uri: campaign.cover_url } : null);
  return (
    <CampaignPage title={tr("Campaign details")}>
      {cover && (
        <Image
          source={cover}
          contentFit="cover"
          style={s.cover}
          accessibilityLabel={
            campaign.image_key === "marine-debris" ? tr("Marine debris on Midway Atoll") : campaignTitle(campaign)
          }
        />
      )}
      {photo?.credit && <Text style={s.credit}>{photo.credit}</Text>}
      <Text style={s.eyebrow}>{tr(campaign.category)}</Text>
      <Text style={s.title}>{campaignTitle(campaign)}</Text>
      <Text style={styles.body}>{campaign.organizer}</Text>
      <View style={s.card}>
        <Text style={s.sectionTitle}>{tr("About this campaign")}</Text>
        <Text style={s.body}>{edition(campaign.description, campaign.description_vi)}</Text>
        {campaign.goal_usd !== null && (
          <Line label={tr("Campaign goal")} value={money(campaign.goal_usd)} />
        )}
      </View>
      <Button
        label={tr("Make a pledge")}
        id="1581:1459"
        onPress={() => {
          c.setValue("pledgeName", data.profile.display_name || "");
          newPledge(c);
        }}
      />
      <Button
        secondary
        label={tr("Campaign updates")}
        onPress={() => c.go("1581:1806")}
      />
      <Button
        secondary
        label={tr("Impact report")}
        onPress={() => c.go("1581:1860")}
      />
      <Button secondary label={tr("Supporters")} onPress={() => c.go("1581:1516")} />
    </CampaignPage>
  );
}

export function PledgeAmountScreen() {
  const { c, data } = useLiveData(),
    v = c.values;
  return (
    <CampaignPage title={tr("Make a pledge")}>
      <Text style={s.title}>{savedCampaignTitle(data.campaigns, v.campaign, v.campaignId)}</Text>
      <Text style={s.body}>{tr("Choose an amount in US dollars.")}</Text>
      <Text style={s.sectionTitle}>{tr("Pledge amount")}</Text>
      <View style={s.chips}>
        {["2", "5", "10", "20"].map((a) => (
          <Pressable
            key={a}
            accessibilityRole="button"
            accessibilityState={{ selected: v.amount === a }}
            onPress={() => c.setValue("amount", a)}
            style={[s.chip, v.amount === a && s.activeChip]}
          >
            <Text style={[s.chipText, v.amount === a && s.activeText]}>
              {"$" + a}
            </Text>
          </Pressable>
        ))}
      </View>
      <Text style={s.label}>{tr("Custom amount (USD)")}</Text>
      <TextInput
        testID="pledge-amount"
        accessibilityLabel={tr("Custom pledge amount")}
        placeholder="0.00"
        keyboardType="decimal-pad"
        maxLength={14}
        value={v.amount || ""}
        onChangeText={(t) => c.setValue("amount", t)}
        style={s.input}
      />
      <Button
        label={tr("Continue")}
        id="1581:1626"
        onPress={c.binding.actions["1581:1626"]}
      />
    </CampaignPage>
  );
}

export function PledgeDetailsScreen() {
  const { c, data } = useLiveData(),
    v = c.values;
  const anon = v.anonymous === "yes",
    valid = Number((v.amount || "").replace(",", "."));
  return (
    <CampaignPage title={tr("Pledge details")}>
      <View style={s.card}>
        <Text style={styles.body}>{savedCampaignTitle(data.campaigns, v.campaign, v.campaignId)}</Text>
        <Text style={s.amount}>{money(valid || 0)}</Text>
      </View>
      <View style={s.switchRow}>
        <View style={s.flex}>
          <Text style={s.sectionTitle}>{tr("Use “Anonymous”")}</Text>
          <Text style={styles.body}>{tr("Choose the name on your acknowledgment.")}</Text>
        </View>
        <Switch
          accessibilityLabel={tr("Use Anonymous")}
          value={anon}
          onValueChange={(yes) => c.setValue("anonymous", yes ? "yes" : "no")}
        />
      </View>
      {!anon && (
        <>
          <Text style={s.label}>{tr("Supporter name")}</Text>
          <TextInput
            accessibilityLabel={tr("Supporter name")}
            maxLength={80}
            value={v.pledgeName ?? data.profile.display_name ?? ""}
            placeholder={tr("Ocean Project supporter")}
            onChangeText={(t) => c.setValue("pledgeName", t)}
            style={s.input}
          />
        </>
      )}
      <Text style={s.label}>{tr("Personal note (optional)")}</Text>
      <TextInput
        accessibilityLabel={tr("Personal note")}
        multiline
        maxLength={500}
        placeholder={tr("What brings you to this campaign?")}
        value={v.donationNote || ""}
        onChangeText={(t) => c.setValue("donationNote", t)}
        style={[s.input, s.note]}
      />
      <Text style={styles.body}>{tr("Your pledge and note are saved in your personal history.")}</Text>
      <Button
        label={tr("Review pledge")}
        id="1581:1682"
        onPress={() =>
          c.run(async () => {
            pledgeAmount(v.amount);
            c.go("1581:1711");
          })
        }
      />
    </CampaignPage>
  );
}

export function ReviewPledge() {
  const { c, data } = useLiveData(),
    v = c.values;
  const campaign = data.campaigns.find((row) => row.id === v.campaignId);
  return (
    <CampaignPage title={tr("Review pledge")}>
      <View style={s.card}>
        <Line label={tr("Campaign")} value={savedCampaignTitle(data.campaigns, v.campaign, v.campaignId)} />
        <Line label={tr("Organizer")} value={campaign?.organizer || "—"} />
        <Line
          label={tr("Pledged amount")}
          value={money(Number((v.amount || "").replace(",", ".")) || 0)}
        />
        <Line
          label={tr("Supporter")}
          value={pledgeName(v, data.profile.display_name)}
        />
        {!!v.donationNote?.trim() && (
          <Line label={tr("Personal note")} value={v.donationNote.trim()} />
        )}
      </View>
      <Text style={s.body}>{tr("Saving records your intention to support this campaign.")}</Text>
      <Button
        label={tr("Save pledge")}
        id="1581:1733"
        onPress={c.binding.actions["1581:1733"]}
      />
      <View style={s.chips}>
        <Button
          secondary
          label={tr("Edit amount")}
          onPress={() => c.go("1581:1601")}
        />
        <Button
          secondary
          label={tr("Edit details")}
          onPress={() => c.go("1581:1655")}
        />
      </View>
    </CampaignPage>
  );
}

export function PledgeSuccess() {
  const { c, data } = useLiveData();
  const p = selectedPledge(c.values, data.pledges);
  if (!p)
    return (
      <CampaignPage title={tr("Your pledge")}>
        <Button label={tr("My pledge history")} onPress={() => c.go("1581:1920")} />
      </CampaignPage>
    );
  return (
    <CampaignPage title={tr("Pledge recorded")}>
      <Image
        source={require("../../../assets/figma/mobile/456fb.svg")}
        contentFit="contain"
        style={s.seal}
      />
      <Text style={s.title}>{tr("Thank you for your pledge")}</Text>
      <View style={s.card}>
        <Text style={s.amount}>{money(Number(p.amount))}</Text>
        <Text style={s.value}>{savedCampaignTitle(data.campaigns, p.campaign, p.campaign_id)}</Text>
      </View>
      <Button
        label={tr("View acknowledgment")}
        id="1581:1773"
        onPress={() => c.go("1581:1986")}
      />
      <Button
        secondary
        label={tr("My pledge history")}
        onPress={() => c.go("1581:1920")}
      />
      <Button
        secondary
        label={tr("Share pledge")}
        onPress={() =>
          c.run(async () => {
            await shareText(acknowledgment(p, savedCampaignTitle(data.campaigns, p.campaign, p.campaign_id)));
          })
        }
      />
      <Button
        secondary
        label={tr("Back to Events")}
        onPress={() => c.go("258:426")}
      />
    </CampaignPage>
  );
}

export function PledgeHistory() {
  const { c, data, loading } = useLiveData(),
    [date, setDate] = useState("");
  const period = c.values.pledgePeriod || "all";
  const selected = selectedPledge(c.values, data.pledges);
  const history =
    selected && !data.pledges.some((row) => row.id === selected.id)
      ? [selected, ...data.pledges]
      : data.pledges;
  const now = new Date();
  const rows = history.filter(
    (p) =>
      period === "all" ||
      (period === "year"
        ? new Date(p.created_at).getFullYear() === now.getFullYear()
        : localDate(p.created_at) === date),
  );
  const pledged = rows.filter(
    (p) => p.status === "pledged" || p.status === "pending",
  );
  return (
    <CampaignPage title={tr("Pledge history")}>
      <View style={s.card}>
        <Text style={styles.body}>{tr("Total pledged in this period")}</Text>
        <Text style={s.amount}>
          {money(pledged.reduce((t, p) => t + Number(p.amount), 0))}
        </Text>
        <Text style={s.body}>
          {pledged.length} {pledged.length === 1 ? tr("pledge") : tr("pledges")}
        </Text>
      </View>
      <View style={s.chips}>
        {[
          ["all", "All time"],
          ["year", "This year"],
          ["date", "Select date"],
        ].map(([key, title]) => (
          <Pressable
            key={key}
            accessibilityRole="button"
            accessibilityState={{ selected: period === key }}
            style={[s.chip, period === key && s.activeChip]}
            onPress={() => c.setValue("pledgePeriod", key)}
          >
            <Text style={[s.chipText, period === key && s.activeText]}>
              {tr(title)}
            </Text>
          </Pressable>
        ))}
      </View>
      {period === "date" && (
        <TextInput
          accessibilityLabel={tr("Pledge date")}
          placeholder="YYYY-MM-DD"
          maxLength={10}
          value={date}
          onChangeText={setDate}
          style={s.input}
        />
      )}
      {rows.map((p) => (
        <View key={p.id} style={s.row}>
          <Text style={s.value}>{savedCampaignTitle(data.campaigns, p.campaign, p.campaign_id)}</Text>
          <Text style={s.body}>
            {money(Number(p.amount))} ·{" "}
            {new Date(p.created_at).toLocaleDateString(uiLocale())}
          </Text>
          <Text style={s.eyebrow}>{tr(pledgeStatus(p.status))}</Text>
          {p.status !== "failed" && (
            <Button
              secondary
              label={tr("View acknowledgment")}
              onPress={() => {
                c.setValue("pledgeId", p.id);
                c.go("1581:1986");
              }}
            />
          )}
        </View>
      ))}
      {!rows.length && (
        <Text style={s.body}>
          {loading ? tr("Loading pledges…") : period === "date" && !date ? tr("Enter a date to see your pledges.") : tr("No pledges in this period.")}
        </Text>
      )}
      <Button
        secondary
        label={tr("Browse campaigns")}
        onPress={() => c.go("1581:1359")}
      />
    </CampaignPage>
  );
}

export function PledgeAcknowledgment() {
  const { c, data } = useLiveData();
  const p = selectedPledge(c.values, data.pledges);
  if (!p || p.status === "failed")
    return (
      <CampaignPage title={tr("Acknowledgment")}>
        <Button label={tr("My pledge history")} onPress={() => c.go("1581:1920")} />
      </CampaignPage>
    );
  const campaignLabel = savedCampaignTitle(data.campaigns, p.campaign, p.campaign_id);
  const receiptTitle =
    p.status === "confirmed"
      ? tr("Contribution acknowledgment")
      : tr("Pledge acknowledgment");
  const date = new Date(p.created_at).toLocaleDateString(uiLocale()),
    amount = money(Number(p.amount));
  return (
    <CampaignPage title={tr("Acknowledgment")}>
      <View style={s.document}>
        <Text style={s.eyebrow}>OCEAN PROJECT</Text>
        <Text style={s.title}>{receiptTitle}</Text>
        <Line label={tr("Supporter")} value={p.donor_name} />
        <Line label={tr("Campaign")} value={campaignLabel} />
        <Line
          label={
            p.status === "confirmed" ? tr("Confirmed amount") : tr("Pledged amount")
          }
          value={amount}
        />
        <Line label={tr("Date")} value={date} />
        <Line label={tr("Reference")} value={p.id} />
      </View>
      <Button
        label={tr("Save PDF")}
        id="1581:2005"
        onPress={() =>
          c.run(() =>
            exportReport("PDF", "Ocean Project · " + receiptTitle, [
              [date, campaignLabel, amount],
              ["", tr("Supporter"), p.donor_name],
              ["", tr("Reference"), p.id],
            ]),
          )
        }
      />
      <Button
        secondary
        label={tr("Share")}
        onPress={() =>
          c.run(async () => {
            await shareText(acknowledgment(p, campaignLabel));
          })
        }
      />
      <Button
        secondary
        label={tr("My pledge history")}
        onPress={() => c.go("1581:1920")}
      />
    </CampaignPage>
  );
}

const s = StyleSheet.create({
  title: {
    fontSize: 26,
    lineHeight: 32,
    color: "#091727",
    fontFamily: "AfacadFlux_700Bold",
  },
  sectionTitle: { ...styles.title, fontSize: 19, lineHeight: 24 },
  label: { ...styles.title, marginTop: 7 },
  value: { ...styles.title, fontSize: 17 },
  eyebrow: { color: "#07677d", fontFamily: "AfacadFlux_700Bold", fontSize: 14 },
  body: { ...styles.body, fontSize: 16, lineHeight: 22 },
  credit: { ...styles.body, fontSize: 13 },
  cover: { alignSelf: "stretch", height: 175, borderRadius: 14 },
  card: {
    backgroundColor: "#edfbff",
    borderColor: "#c9d5de",
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    gap: 8,
    marginVertical: 8,
  },
  document: {
    backgroundColor: "#edfbff",
    borderColor: "#a5e0f2",
    borderWidth: 1,
    borderRadius: 16,
    padding: 20,
    gap: 8,
  },
  amount: { fontSize: 29, color: "#08778d", fontFamily: "AfacadFlux_700Bold" },
  row: { ...styles.row, gap: 8 },
  line: {
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: "#c9d5de",
    gap: 3,
  },
  flex: { flex: 1 },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 10,
  },
  input: {
    borderColor: "#a9c0cc",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    minHeight: 48,
    ...styles.body,
    fontSize: 16,
    color: "#091727",
  },
  note: { minHeight: 100, textAlignVertical: "top" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    minHeight: 44,
    minWidth: 58,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 13,
    borderWidth: 1,
    borderColor: "#bbd5df",
    borderRadius: 22,
    backgroundColor: "#f2f5f6",
  },
  chipText: { ...styles.title, fontSize: 16 },
  activeChip: { backgroundColor: "#0b8197", borderColor: "#0b8197" },
  activeText: { color: "#fff" },
  button: {
    minHeight: 48,
    marginTop: 4,
    paddingHorizontal: 16,
    paddingVertical: 10,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#43c4d6",
    borderRadius: 25,
  },
  buttonText: {
    fontFamily: "AfacadFlux_700Bold",
    fontSize: 17,
    textAlign: "center",
    color: "#083842",
  },
  secondary: {
    backgroundColor: "#fff",
    borderColor: "#66b7c6",
    borderWidth: 1,
  },
  secondaryText: { color: "#176778" },
  seal: { width: 94, height: 94, alignSelf: "center", marginVertical: 12 },
});
