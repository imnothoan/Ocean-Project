import { edition, tr } from '../../i18n/messages';
import { useEffect, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { Image } from "expo-image";
import { supabase } from "../../lib/supabase";
import { ListRow, SmallButton, styles, useLiveData } from "./live";
import { matchesQuery } from "./communityView";
import { communityPhoto } from "./communityPhotos";
import { DetailPage as CampaignPage } from "./DetailPage";
import { campaignTitle, money } from "./donations";

export function CampaignList() {
  const { c, data, loading } = useLiveData();
  const v = c.values,
    category = v.fundCategory || "All";
  const rows = data.campaigns.filter(
    (a) =>
      (category === "All" || a.category === category) &&
      matchesQuery(v.fundQuery || "", a.name, a.name_vi, a.category, tr(a.category), a.organizer),
  );
  return (
    <CampaignPage title={tr('Campaigns')}>
      <TextInput
        accessibilityLabel={tr('Search campaigns')}
        placeholder={tr('Search campaigns')}
        value={v.fundQuery || ''}
        onChangeText={(q) => c.setValue('fundQuery', q)}
        style={[styles.row, styles.body, { minHeight: 48 }]}
      />
      <View style={styles.actions}>
        {["All", "Cleanups", "Wildlife", "Reefs", "Other"].map((x) => (
          <SmallButton
            key={x}
            label={tr(x)}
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
            accessibilityLabel={campaignTitle(a)}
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
              <Text style={styles.body}>{tr(a.category)}</Text>
              <Text style={styles.title}>{campaignTitle(a)}</Text>
              <Text style={styles.body}>{a.organizer}</Text>
              {a.goal_usd !== null && (
                <Text style={styles.body}>{tr('Goal {value}', { value: money(a.goal_usd) })}</Text>
              )}
            </View>
          </Pressable>
        );
      })}
      {!rows.length && (
        <Text style={styles.body}>
          {loading
            ? tr('Loading campaigns…')
            : data.campaigns.length
              ? tr('No matching campaigns.')
              : tr('No campaigns published yet.')}
        </Text>
      )}
      <SmallButton label={tr('My pledge history')} onPress={() => c.go('1581:1920')} />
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
    { id: string; title: string; body: string; title_vi: string | null; body_vi: string | null }[]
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
      .select("id,title,body,title_vi,body_vi")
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
        view === 'supporters'
          ? tr('Supporters')
          : view === 'impact'
            ? tr('Impact report')
            : tr('Campaign updates')
      }
    >
      {campaign && <Text style={styles.heading}>{campaignTitle(campaign)}</Text>}
      {records.map((record) => (
        <ListRow
          key={record.id}
          title={edition(record.title, record.title_vi)}
          description={edition(record.body, record.body_vi)}
        />
      ))}
      {!!error && (
        <SmallButton
          label={tr('Retry loading updates')}
          onPress={() => setRetry((value) => value + 1)}
        />
      )}
      {!records.length && !error && (
        <Text style={styles.body}>
          {loading
            ? tr('Loading…')
            : view === 'supporters'
              ? tr('Supporter names are private. Your pledges appear in your personal history.')
              : view === 'impact'
                ? tr('No impact measurements published yet.')
                : tr('No campaign updates published yet.')}
        </Text>
      )}
      <SmallButton label={tr('My pledge history')} onPress={() => c.go('1581:1920')} />
      {view === 'impact' && (
        <SmallButton label={tr('Export my activity')} onPress={() => c.go('311:1506')} />
      )}
    </CampaignPage>
  );
}
