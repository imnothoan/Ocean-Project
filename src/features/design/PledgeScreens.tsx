import { useState, type ReactNode } from "react";
import { Image } from "expo-image";
import {
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { Frame } from "./components";
import { FlowSection, styles, useLiveData } from "./live";
import { communityPhoto } from "./communityPhotos";
import {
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

export function CampaignPage({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const { c } = useLiveData();
  return (
    <Frame id={c.id} width={393} height={852} background="#fff">
      <FlowSection top={68} padding={24}>
        <View style={s.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            onPress={c.back}
            style={s.back}
          >
            <Image
              source={require("../../../assets/figma/mobile/9e88c.svg")}
              style={s.backIcon}
            />
          </Pressable>
          <Text accessibilityRole="header" style={s.headerTitle}>
            {title}
          </Text>
          <View style={s.back} />
        </View>
        {children}
      </FlowSection>
    </Frame>
  );
}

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

function acknowledgment(p: Pledge) {
  return [
    pledgeStatus(p.status),
    p.campaign,
    money(Number(p.amount)),
    p.donor_name,
    new Date(p.created_at).toLocaleDateString(),
    "Reference " + p.id,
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
    <CampaignPage title="Campaign details">
      {cover && (
        <Image
          source={cover}
          contentFit="cover"
          style={s.cover}
          accessibilityLabel={
            campaign.image_key === "marine-debris"
              ? "Marine debris on Midway Atoll"
              : campaign.name
          }
        />
      )}
      {photo?.credit && <Text style={s.credit}>{photo.credit}</Text>}
      <Text style={s.eyebrow}>{campaign.category}</Text>
      <Text style={s.title}>{campaign.name}</Text>
      <Text style={styles.body}>{campaign.organizer}</Text>
      <View style={s.card}>
        <Text style={s.sectionTitle}>About this campaign</Text>
        <Text style={s.body}>{campaign.description}</Text>
        {campaign.goal_usd !== null && (
          <Line label="Campaign goal" value={money(campaign.goal_usd)} />
        )}
      </View>
      <Button
        label="Make a pledge"
        id="1581:1459"
        onPress={() => {
          c.setValue("pledgeName", data.profile.display_name || "");
          newPledge(c);
        }}
      />
      <Button
        secondary
        label="Campaign updates"
        onPress={() => c.go("1581:1806")}
      />
      <Button
        secondary
        label="Impact report"
        onPress={() => c.go("1581:1860")}
      />
      <Button secondary label="Supporters" onPress={() => c.go("1581:1516")} />
    </CampaignPage>
  );
}

export function PledgeAmountScreen() {
  const { c } = useLiveData(),
    v = c.values;
  return (
    <CampaignPage title="Make a pledge">
      <Text style={s.title}>{v.campaign}</Text>
      <Text style={s.body}>Choose an amount in US dollars.</Text>
      <Text style={s.sectionTitle}>Pledge amount</Text>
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
      <Text style={s.label}>Custom amount (USD)</Text>
      <TextInput
        testID="pledge-amount"
        accessibilityLabel="Custom pledge amount"
        placeholder="0.00"
        keyboardType="decimal-pad"
        maxLength={14}
        value={v.amount || ""}
        onChangeText={(t) => c.setValue("amount", t)}
        style={s.input}
      />
      <Button
        label="Continue"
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
    <CampaignPage title="Pledge details">
      <View style={s.card}>
        <Text style={styles.body}>{v.campaign}</Text>
        <Text style={s.amount}>{money(valid || 0)}</Text>
      </View>
      <View style={s.switchRow}>
        <View style={s.flex}>
          <Text style={s.sectionTitle}>Use “Anonymous”</Text>
          <Text style={styles.body}>
            Choose the name on your acknowledgment.
          </Text>
        </View>
        <Switch
          accessibilityLabel="Use Anonymous"
          value={anon}
          onValueChange={(yes) => c.setValue("anonymous", yes ? "yes" : "no")}
        />
      </View>
      {!anon && (
        <>
          <Text style={s.label}>Supporter name</Text>
          <TextInput
            accessibilityLabel="Supporter name"
            maxLength={80}
            value={v.pledgeName ?? data.profile.display_name ?? ""}
            placeholder="Ocean Project supporter"
            onChangeText={(t) => c.setValue("pledgeName", t)}
            style={s.input}
          />
        </>
      )}
      <Text style={s.label}>Personal note (optional)</Text>
      <TextInput
        accessibilityLabel="Personal note"
        multiline
        maxLength={500}
        placeholder="What brings you to this campaign?"
        value={v.donationNote || ""}
        onChangeText={(t) => c.setValue("donationNote", t)}
        style={[s.input, s.note]}
      />
      <Text style={styles.body}>
        Your pledge and note are saved in your personal history.
      </Text>
      <Button
        label="Review pledge"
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
    <CampaignPage title="Review pledge">
      <View style={s.card}>
        <Line label="Campaign" value={v.campaign} />
        <Line label="Organizer" value={campaign?.organizer || "—"} />
        <Line
          label="Pledged amount"
          value={money(Number((v.amount || "").replace(",", ".")) || 0)}
        />
        <Line
          label="Supporter"
          value={pledgeName(v, data.profile.display_name)}
        />
        {!!v.donationNote?.trim() && (
          <Line label="Personal note" value={v.donationNote.trim()} />
        )}
      </View>
      <Text style={s.body}>
        Saving records your intention to support this campaign.
      </Text>
      <Button
        label="Save pledge"
        id="1581:1733"
        onPress={c.binding.actions["1581:1733"]}
      />
      <View style={s.chips}>
        <Button
          secondary
          label="Edit amount"
          onPress={() => c.go("1581:1601")}
        />
        <Button
          secondary
          label="Edit details"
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
      <CampaignPage title="Your pledge">
        <Button label="My pledge history" onPress={() => c.go("1581:1920")} />
      </CampaignPage>
    );
  return (
    <CampaignPage title="Pledge recorded">
      <Image
        source={require("../../../assets/figma/mobile/456fb.svg")}
        contentFit="contain"
        style={s.seal}
      />
      <Text style={s.title}>Thank you for your pledge</Text>
      <View style={s.card}>
        <Text style={s.amount}>{money(Number(p.amount))}</Text>
        <Text style={s.value}>{p.campaign}</Text>
      </View>
      <Button
        label="View acknowledgment"
        id="1581:1773"
        onPress={() => c.go("1581:1986")}
      />
      <Button
        secondary
        label="My pledge history"
        onPress={() => c.go("1581:1920")}
      />
      <Button
        secondary
        label="Share pledge"
        onPress={() =>
          c.run(async () => {
            await shareText(acknowledgment(p));
          })
        }
      />
      <Button
        secondary
        label="Back to Events"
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
    <CampaignPage title="Pledge history">
      <View style={s.card}>
        <Text style={styles.body}>Total pledged in this period</Text>
        <Text style={s.amount}>
          {money(pledged.reduce((t, p) => t + Number(p.amount), 0))}
        </Text>
        <Text style={s.body}>
          {pledged.length} {pledged.length === 1 ? "pledge" : "pledges"}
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
              {title}
            </Text>
          </Pressable>
        ))}
      </View>
      {period === "date" && (
        <TextInput
          accessibilityLabel="Pledge date"
          placeholder="YYYY-MM-DD"
          maxLength={10}
          value={date}
          onChangeText={setDate}
          style={s.input}
        />
      )}
      {rows.map((p) => (
        <View key={p.id} style={s.row}>
          <Text style={s.value}>{p.campaign}</Text>
          <Text style={s.body}>
            {money(Number(p.amount))} ·{" "}
            {new Date(p.created_at).toLocaleDateString()}
          </Text>
          <Text style={s.eyebrow}>{pledgeStatus(p.status)}</Text>
          {p.status !== "failed" && (
            <Button
              secondary
              label="View acknowledgment"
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
          {loading
            ? "Loading pledges…"
            : period === "date" && !date
              ? "Enter a date to see your pledges."
              : "No pledges in this period."}
        </Text>
      )}
      <Button
        secondary
        label="Browse campaigns"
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
      <CampaignPage title="Acknowledgment">
        <Button label="My pledge history" onPress={() => c.go("1581:1920")} />
      </CampaignPage>
    );
  const receiptTitle =
    p.status === "confirmed"
      ? "Contribution acknowledgment"
      : "Pledge acknowledgment";
  const date = new Date(p.created_at).toLocaleDateString(),
    amount = money(Number(p.amount));
  return (
    <CampaignPage title="Acknowledgment">
      <View style={s.document}>
        <Text style={s.eyebrow}>OCEAN PROJECT</Text>
        <Text style={s.title}>{receiptTitle}</Text>
        <Line label="Supporter" value={p.donor_name} />
        <Line label="Campaign" value={p.campaign} />
        <Line
          label={
            p.status === "confirmed" ? "Confirmed amount" : "Pledged amount"
          }
          value={amount}
        />
        <Line label="Date" value={date} />
        <Line label="Reference" value={p.id} />
      </View>
      <Button
        label="Save PDF"
        id="1581:2005"
        onPress={() =>
          c.run(() =>
            exportReport("PDF", "Ocean Project · " + receiptTitle, [
              [date, p.campaign, amount],
              ["", "Supporter", p.donor_name],
              ["", "Reference", p.id],
            ]),
          )
        }
      />
      <Button
        secondary
        label="Share"
        onPress={() =>
          c.run(async () => {
            await shareText(acknowledgment(p));
          })
        }
      />
      <Button
        secondary
        label="My pledge history"
        onPress={() => c.go("1581:1920")}
      />
    </CampaignPage>
  );
}

const s = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 14,
  },
  headerTitle: {
    flexShrink: 1,
    backgroundColor: "#a5e0f2",
    borderRadius: 20,
    overflow: "hidden",
    textAlign: "center",
    paddingVertical: 9,
    paddingHorizontal: 17,
    color: "#304f61",
    fontFamily: "AfacadFlux_700Bold",
    fontSize: 20,
  },
  back: { width: 44, minHeight: 44, justifyContent: "center" },
  backIcon: { width: 43, height: 43 },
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
