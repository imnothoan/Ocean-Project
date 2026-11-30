import { useEffect, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { Image } from "expo-image";
import { supabase } from "../../lib/supabase";
import { ListRow, SmallButton, styles, useLiveData } from "./live";
import { matchesQuery } from "./communityView";
import { communityPhoto } from "./communityPhotos";
import { DetailPage as CampaignPage } from "./DetailPage";
import { money } from "./donations";

export function CampaignList() {
  const { c, data, loading } = useLiveData();
  const v = c.values,
    category = v.fundCategory || "All";
  const rows = data.campaigns.filter(
    (a) =>
      (category === "All" || a.category === category) &&
      matchesQuery(v.fundQuery || "", a.name, a.category, a.organizer),
  );
  return (
    <CampaignPage title="Campaigns">
      <TextInput
        accessibilityLabel="Search campaigns"
        placeholder="Search campaigns"
        value={v.fundQuery || ""}
        onChangeText={(q) => c.setValue("fundQuery", q)}
        style={[styles.row, styles.body, { minHeight: 48 }]}
      />
      <View style={styles.actions}>
        {["All", "Cleanups", "Wildlife", "Reefs", "Other"].map((x) => (
          <SmallButton
            key={x}
            label={x}
            selected={category === x}
            onPress={() => c.setValue("fundCategory", x)}
          />
        ))}
      </View>
      {rows.map((a) => {
        const photo = communityPhoto(a.image_key);
        const source =
          photo?.source ?? (a.cover_url ? { uri: a.cover_url } : null);
        return (
          <Pressable
            key={a.id}
            accessibilityRole="button"
            accessibilityLabel={a.name}
            onPress={() => {
              c.setValue("campaignId", a.id);
              c.setValue("campaign", a.name);
              c.go("1581:1458");
            }}
            style={[
              styles.row,
              {
                flexDirection: "row",
                alignItems: "center",
                gap: 12,
                backgroundColor: "#edfbff",
              },
            ]}
          >
            {source && (
              <Image
                source={source}
                contentFit="cover"
                style={{ width: "30%", height: 116, borderRadius: 8 }}
              />
            )}
            <View style={{ flex: 1, gap: 5 }}>
              <Text style={styles.body}>{a.category}</Text>
              <Text style={styles.title}>{a.name}</Text>
              <Text style={styles.body}>{a.organizer}</Text>
              {a.goal_usd !== null && (
                <Text style={styles.body}>{"Goal " + money(a.goal_usd)}</Text>
              )}
            </View>
          </Pressable>
        );
      })}
      {!rows.length && (
        <Text style={styles.body}>
          {loading
            ? "Loading campaigns…"
            : data.campaigns.length
              ? "No matching campaigns."
              : "No campaigns published yet."}
        </Text>
      )}
      <SmallButton
        label="My pledge history"
        onPress={() => c.go("1581:1920")}
      />
    </CampaignPage>
  );
}
export function CampaignRecords({
  view,
}: {
  view: "supporters" | "updates" | "impact";
}) {
  const { c, data } = useLiveData();
  const campaign = data.campaigns.find((row) => row.id === c.values.campaignId);
  const [records, setRecords] = useState<
    { id: string; title: string; body: string }[]
  >([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    setRecords([]);
    setError("");
    if (!campaign || view === "supporters") {
      setLoading(false);
      return;
    }
    setLoading(true);
    supabase
      .from("campaign_updates")
      .select("id,title,body")
      .eq("campaign_id", campaign.id)
      .eq("kind", view === "impact" ? "impact" : "update")
      .order("published_at", { ascending: false })
      .then((response) => {
        if (active) {
          setRecords(response.data ?? []);
          setError(response.error?.message ?? "");
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [campaign?.id, view, retry]);
  return (
    <CampaignPage
      title={
        view === "supporters"
          ? "Supporters"
          : view === "impact"
            ? "Impact report"
            : "Campaign updates"
      }
    >
      {campaign && <Text style={styles.heading}>{campaign.name}</Text>}
      {records.map((record) => (
        <ListRow
          key={record.id}
          title={record.title}
          description={record.body}
        />
      ))}
      {!!error && (
        <SmallButton
          label="Retry loading updates"
          onPress={() => setRetry((value) => value + 1)}
        />
      )}
      {!records.length && !error && (
        <Text style={styles.body}>
          {loading
            ? "Loading…"
            : view === "supporters"
              ? "Supporter names are private. Your pledges appear in your personal history."
              : view === "impact"
                ? "No impact measurements published yet."
                : "No campaign updates published yet."}
        </Text>
      )}
      <SmallButton
        label="My pledge history"
        onPress={() => c.go("1581:1920")}
      />
      {view === "impact" && (
        <SmallButton
          label="Export my activity"
          onPress={() => c.go("311:1506")}
        />
      )}
    </CampaignPage>
  );
}
