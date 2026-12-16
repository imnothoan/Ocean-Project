import { edition, uiLocale } from '../../i18n/messages';
import { randomUUID } from "expo-crypto";
import { createDonation } from "../../lib/services";
import {
  action,
  required,
  result,
  type Controller,
  type Values,
} from "./workflow";

export type Pledge = {
  id: string;
  amount: number;
  campaign: string;
  campaign_id?: string | null;
  donor_name: string;
  note: string | null;
  status: string;
  created_at: string;
};

export const money = (amount: number) =>
  new Intl.NumberFormat(uiLocale(), { style: 'currency', currency: 'USD' }).format(amount);

type CampaignName = { id: string; name: string; name_vi?: string | null };

export function campaignTitle(campaign: CampaignName) {
  return edition(campaign.name, campaign.name_vi);
}

export function savedCampaignTitle(campaigns: CampaignName[], original: string, id?: string | null) {
  const live = campaigns.find((campaign) => (id ? campaign.id === id : campaign.name === original));
  return live ? campaignTitle(live) : original;
}

export function pledgeAmount(value: string | undefined) {
  const input = (value ?? "").trim().replace(",", ".");
  if (
    !/^(?:\d{1,10}(?:\.\d{1,2})?|\.\d{1,2})$/.test(input) ||
    Number(input) <= 0
  )
    throw new Error(
      "Enter an amount greater than zero, with up to two decimal places.",
    );
  return Number(input);
}

export function selectedPledge(values: Values, rows: Pledge[]) {
  const row = rows.find((p) => p.id === values.pledgeId);
  if (row || !values.savedPledge) return row;
  // The insert response supplies the acknowledgment while the history request is in flight.
  const saved: Pledge = JSON.parse(values.savedPledge);
  return saved.id === values.pledgeId ? saved : undefined;
}

export function pledgeName(values: Values, profileName: string) {
  return values.anonymous === "yes"
    ? "Anonymous"
    : (values.pledgeName ?? profileName).trim() || "Ocean Project supporter";
}

export function pledgeStatus(status: string) {
  if (status === "confirmed") return "Confirmed contribution";
  if (status === "failed") return "Unsuccessful";
  return "Pledge recorded";
}

export function newPledge(c: Controller) {
  for (const key of [
    "amount",
    "anonymous",
    "donationNote",
    "lastPledge",
    "pendingPledge",
    "pledgeRequestId",
    "pledgeId",
    "savedPledge",
  ])
    c.setValue(key, "");
  c.go("1581:1601");
}

export function donations(c: Controller, profileName = "") {
  const { id, values: v } = c;
  if (id === "1581:1601")
    action(c, ["1581:1626"], () =>
      c.run(async () => {
        pledgeAmount(v.amount);
        c.go("1581:1655");
      }),
    );
  if (id === "1581:1711")
    action(c, ["1581:1733"], () =>
      c.run(async () => {
        const amount = pledgeAmount(v.amount);
        const campaign = required(v.campaign, "Choose a published campaign.");
        const campaignId = required(
          v.campaignId,
          "Choose a published campaign.",
        );
        const donor = pledgeName(v, profileName);
        const note = (v.donationNote ?? "").trim();
        if (donor.length > 80 || Array.from(note).length > 500)
          throw new Error("Shorten the name or message before saving.");
        const fingerprint = JSON.stringify([campaignId, amount, donor, note]);
        if (v.pledgeId && v.lastPledge === fingerprint) {
          c.go("1581:1764");
          return;
        }
        const requestId =
          v.pendingPledge === fingerprint && v.pledgeRequestId
            ? v.pledgeRequestId
            : randomUUID();
        c.setValue("pendingPledge", fingerprint);
        c.setValue("pledgeRequestId", requestId);
        const pledge = result(
          await createDonation(
            donor,
            amount,
            campaign,
            note,
            requestId,
            campaignId,
          ),
        );
        if (!pledge) throw new Error("Could not save your pledge. Try again.");
        c.setValue("savedPledge", JSON.stringify(pledge));
        c.setValue("pledgeId", pledge.id);
        c.setValue("lastPledge", fingerprint);
        c.refresh('pledge');
        c.go("1581:1764");
      }, true),
    );
}
