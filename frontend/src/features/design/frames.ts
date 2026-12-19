import { Frame01UiCommunityFeedScreen as Frame01UiCommunityFeedScreenView } from "./screens/Frame01UiCommunityFeedScreen";
import { Frame10UiMyProfileEcoImpactScreen as Frame10UiMyProfileEcoImpactScreenView } from "./screens/Frame10UiMyProfileEcoImpactScreen";
import { EventsHomeScreen as EventsHomeScreenView } from "./screens/EventsHomeScreen";
import { AnimatedLogo1Screen as AnimatedLogo1ScreenView } from "./screens/AnimatedLogo1Screen";
import { AnimatedLogo2Screen as AnimatedLogo2ScreenView } from "./screens/AnimatedLogo2Screen";
import { AnimatedLogo3Screen as AnimatedLogo3ScreenView } from "./screens/AnimatedLogo3Screen";
import { AnimatedLogo4Screen as AnimatedLogo4ScreenView } from "./screens/AnimatedLogo4Screen";
import { AnimatedLogo5Screen as AnimatedLogo5ScreenView } from "./screens/AnimatedLogo5Screen";
import { Frame1ReportTypeScreen as Frame1ReportTypeScreenView } from "./screens/Frame1ReportTypeScreen";
import { Q20Screen as Q20ScreenView } from "./screens/Q20Screen";

// Keep the opening and tab roots hot. Metro registers all detail modules in
// the native bundle but initializes each only on first use. The factories
// return the original, stable component (no async boundary or extra view).
const Frame01UiCommunityFeedScreen = () => Frame01UiCommunityFeedScreenView;
const Frame02UiPostDetailsScreen = () =>
  (require("./screens/Frame02UiPostDetailsScreen") as typeof import("./screens/Frame02UiPostDetailsScreen")).Frame02UiPostDetailsScreen;
const Frame03UiCreatePostScreen = () =>
  (require("./screens/Frame03UiCreatePostScreen") as typeof import("./screens/Frame03UiCreatePostScreen")).Frame03UiCreatePostScreen;
const Frame05UiGroupsOrganizationsScreen = () =>
  (require("./screens/Frame05UiGroupsOrganizationsScreen") as typeof import("./screens/Frame05UiGroupsOrganizationsScreen")).Frame05UiGroupsOrganizationsScreen;
const Frame06UiOrganizationDetailScreen = () =>
  (require("./screens/Frame06UiOrganizationDetailScreen") as typeof import("./screens/Frame06UiOrganizationDetailScreen")).Frame06UiOrganizationDetailScreen;
const Frame04UiSearchResultsScreen = () =>
  (require("./screens/Frame04UiSearchResultsScreen") as typeof import("./screens/Frame04UiSearchResultsScreen")).Frame04UiSearchResultsScreen;
const Frame09UiShareActivityScreen = () =>
  (require("./screens/Frame09UiShareActivityScreen") as typeof import("./screens/Frame09UiShareActivityScreen")).Frame09UiShareActivityScreen;
const Frame07UiOrganizationMembersScreen = () =>
  (require("./screens/Frame07UiOrganizationMembersScreen") as typeof import("./screens/Frame07UiOrganizationMembersScreen")).Frame07UiOrganizationMembersScreen;
const Frame08UiPublicProfileScreen = () =>
  (require("./screens/Frame08UiPublicProfileScreen") as typeof import("./screens/Frame08UiPublicProfileScreen")).Frame08UiPublicProfileScreen;
const Frame12UiAchievementsBadgesScreen = () =>
  (require("./screens/Frame12UiAchievementsBadgesScreen") as typeof import("./screens/Frame12UiAchievementsBadgesScreen")).Frame12UiAchievementsBadgesScreen;
const Frame14UiLeaderboardScreen = () =>
  (require("./screens/Frame14UiLeaderboardScreen") as typeof import("./screens/Frame14UiLeaderboardScreen")).Frame14UiLeaderboardScreen;
const Frame16UiLevelsRewardsScreen = () =>
  (require("./screens/Frame16UiLevelsRewardsScreen") as typeof import("./screens/Frame16UiLevelsRewardsScreen")).Frame16UiLevelsRewardsScreen;
const Frame15UiPointsHistoryScreen = () =>
  (require("./screens/Frame15UiPointsHistoryScreen") as typeof import("./screens/Frame15UiPointsHistoryScreen")).Frame15UiPointsHistoryScreen;
const Frame11UiEditProfileScreen = () =>
  (require("./screens/Frame11UiEditProfileScreen") as typeof import("./screens/Frame11UiEditProfileScreen")).Frame11UiEditProfileScreen;
const Frame10UiMyProfileEcoImpactScreen = () => Frame10UiMyProfileEcoImpactScreenView;
const Frame13UiBadgeDetailsScreen = () =>
  (require("./screens/Frame13UiBadgeDetailsScreen") as typeof import("./screens/Frame13UiBadgeDetailsScreen")).Frame13UiBadgeDetailsScreen;
const Frame17UiRedeemRewardScreen = () =>
  (require("./screens/Frame17UiRedeemRewardScreen") as typeof import("./screens/Frame17UiRedeemRewardScreen")).Frame17UiRedeemRewardScreen;
const Frame18UiDailyMissionScreen = () =>
  (require("./screens/Frame18UiDailyMissionScreen") as typeof import("./screens/Frame18UiDailyMissionScreen")).Frame18UiDailyMissionScreen;
const Frame19UiLevelUpScreen = () =>
  (require("./screens/Frame19UiLevelUpScreen") as typeof import("./screens/Frame19UiLevelUpScreen")).Frame19UiLevelUpScreen;
const Frame20UiKnowledgeHubScreen = () =>
  (require("./screens/Frame20UiKnowledgeHubScreen") as typeof import("./screens/Frame20UiKnowledgeHubScreen")).Frame20UiKnowledgeHubScreen;
const Frame21UiWasteSortingGuideScreen = () =>
  (require("./screens/Frame21UiWasteSortingGuideScreen") as typeof import("./screens/Frame21UiWasteSortingGuideScreen")).Frame21UiWasteSortingGuideScreen;
const Frame22UiWasteItemDetailScreen = () =>
  (require("./screens/Frame22UiWasteItemDetailScreen") as typeof import("./screens/Frame22UiWasteItemDetailScreen")).Frame22UiWasteItemDetailScreen;
const Frame23UiSpeciesLibraryScreen = () =>
  (require("./screens/Frame23UiSpeciesLibraryScreen") as typeof import("./screens/Frame23UiSpeciesLibraryScreen")).Frame23UiSpeciesLibraryScreen;
const Frame24UiSpeciesDetailScreen = () =>
  (require("./screens/Frame24UiSpeciesDetailScreen") as typeof import("./screens/Frame24UiSpeciesDetailScreen")).Frame24UiSpeciesDetailScreen;
const Frame25UiGreenLivingTipsScreen = () =>
  (require("./screens/Frame25UiGreenLivingTipsScreen") as typeof import("./screens/Frame25UiGreenLivingTipsScreen")).Frame25UiGreenLivingTipsScreen;
const Frame26UiGuideDetailScreen = () =>
  (require("./screens/Frame26UiGuideDetailScreen") as typeof import("./screens/Frame26UiGuideDetailScreen")).Frame26UiGuideDetailScreen;
const Frame27UiSortingQuizScreen = () =>
  (require("./screens/Frame27UiSortingQuizScreen") as typeof import("./screens/Frame27UiSortingQuizScreen")).Frame27UiSortingQuizScreen;
const EventsSearchFilterScreen = () =>
  (require("./screens/EventsSearchFilterScreen") as typeof import("./screens/EventsSearchFilterScreen")).EventsSearchFilterScreen;
const OrganizerFilterScreen = () =>
  (require("./screens/EventsSearchFilterScreen") as typeof import("./screens/EventsSearchFilterScreen")).OrganizerFilterScreen;
const EventCalendarScreen = () =>
  (require("./screens/EventCalendarScreen") as typeof import("./screens/EventCalendarScreen")).EventCalendarScreen;
const EventDetailScreen = () =>
  (require("./screens/EventDetailScreen") as typeof import("./screens/EventDetailScreen")).EventDetailScreen;
const EventRegistrationScreen = () =>
  (require("./screens/EventRegistrationScreen") as typeof import("./screens/EventRegistrationScreen")).EventRegistrationScreen;
const EventChecklistScreen = () =>
  (require("./screens/EventChecklistScreen") as typeof import("./screens/EventChecklistScreen")).EventChecklistScreen;
const MyEventScreen = () =>
  (require("./screens/MyEventScreen") as typeof import("./screens/MyEventScreen")).MyEventScreen;
const EventGroupChatScreen = () =>
  (require("./screens/EventGroupChatScreen") as typeof import("./screens/EventGroupChatScreen")).EventGroupChatScreen;
const EventCheckInScreen = () =>
  (require("./screens/EventCheckInScreen") as typeof import("./screens/EventCheckInScreen")).EventCheckInScreen;
const EventCheckInCompletedScreen = () =>
  (require("./screens/EventCheckInCompletedScreen") as typeof import("./screens/EventCheckInCompletedScreen")).EventCheckInCompletedScreen;
const EventCertificateScreen = () =>
  (require("./screens/EventCertificateScreen") as typeof import("./screens/EventCertificateScreen")).EventCertificateScreen;
const EventFeedbackScreen = () =>
  (require("./screens/EventFeedbackScreen") as typeof import("./screens/EventFeedbackScreen")).EventFeedbackScreen;
const EventsHomeScreen = () => EventsHomeScreenView;
const EventParticipantsScreen = () =>
  (require("./screens/EventParticipantsScreen") as typeof import("./screens/EventParticipantsScreen")).EventParticipantsScreen;
const EventRecapScreen = () =>
  (require("./screens/EventRecapScreen") as typeof import("./screens/EventRecapScreen")).EventRecapScreen;
const CreateEventStep1Screen = () =>
  (require("./screens/CreateEventStep1Screen") as typeof import("./screens/CreateEventStep1Screen")).CreateEventStep1Screen;
const CreateEventStep2Screen = () =>
  (require("./screens/CreateEventStep2Screen") as typeof import("./screens/CreateEventStep2Screen")).CreateEventStep2Screen;
const CreateEventStep4Screen = () =>
  (require("./screens/CreateEventStep4Screen") as typeof import("./screens/CreateEventStep4Screen")).CreateEventStep4Screen;
const EventManageScreen = () =>
  (require("./screens/EventManageScreen") as typeof import("./screens/EventManageScreen")).EventManageScreen;
const EventHomeCtvScreen = () =>
  (require("./screens/EventHomeCtvScreen") as typeof import("./screens/EventHomeCtvScreen")).EventHomeCtvScreen;
const EditEventScreen = () =>
  (require("./screens/EditEventScreen") as typeof import("./screens/EditEventScreen")).EditEventScreen;
const CreateEventStep3Screen = () =>
  (require("./screens/CreateEventStep3Screen") as typeof import("./screens/CreateEventStep3Screen")).CreateEventStep3Screen;
const PostingEventRecapScreen = () =>
  (require("./screens/PostingEventRecapScreen") as typeof import("./screens/PostingEventRecapScreen")).PostingEventRecapScreen;
const ApproveParticipantsScreen = () =>
  (require("./screens/ApproveParticipantsScreen") as typeof import("./screens/ApproveParticipantsScreen")).ApproveParticipantsScreen;
const Frame2CommunityDashboardScreen = () =>
  (require("./screens/Frame2CommunityDashboardScreen") as typeof import("./screens/Frame2CommunityDashboardScreen")).Frame2CommunityDashboardScreen;
const Frame8HeatmapDataOverviewScreen = () =>
  (require("./screens/Frame8HeatmapDataOverviewScreen") as typeof import("./screens/Frame8HeatmapDataOverviewScreen")).Frame8HeatmapDataOverviewScreen;
const Frame9CampaignImpactStatsScreen = () =>
  (require("./screens/Frame9CampaignImpactStatsScreen") as typeof import("./screens/Frame9CampaignImpactStatsScreen")).Frame9CampaignImpactStatsScreen;
const Frame10EcoImpactMetricsScreen = () =>
  (require("./screens/Frame10EcoImpactMetricsScreen") as typeof import("./screens/Frame10EcoImpactMetricsScreen")).Frame10EcoImpactMetricsScreen;
const Frame11EcoHistoryLogScreen = () =>
  (require("./screens/Frame11EcoHistoryLogScreen") as typeof import("./screens/Frame11EcoHistoryLogScreen")).Frame11EcoHistoryLogScreen;
const Frame12ExportShareScreen = () =>
  (require("./screens/Frame12ExportShareScreen") as typeof import("./screens/Frame12ExportShareScreen")).Frame12ExportShareScreen;
const Frame3AreaRankingsScreen = () =>
  (require("./screens/Frame3AreaRankingsScreen") as typeof import("./screens/Frame3AreaRankingsScreen")).Frame3AreaRankingsScreen;
const Frame4TimeTrendsAnalyticsScreen = () =>
  (require("./screens/Frame4TimeTrendsAnalyticsScreen") as typeof import("./screens/Frame4TimeTrendsAnalyticsScreen")).Frame4TimeTrendsAnalyticsScreen;
const Frame5WasteCompositionScreen = () =>
  (require("./screens/Frame5WasteCompositionScreen") as typeof import("./screens/Frame5WasteCompositionScreen")).Frame5WasteCompositionScreen;
const Frame6AreaComparisonScreen = () =>
  (require("./screens/Frame6AreaComparisonScreen") as typeof import("./screens/Frame6AreaComparisonScreen")).Frame6AreaComparisonScreen;
const Frame7AreaDetailsMetricsScreen = () =>
  (require("./screens/Frame7AreaDetailsMetricsScreen") as typeof import("./screens/Frame7AreaDetailsMetricsScreen")).Frame7AreaDetailsMetricsScreen;
const D8DonationCertificateScreen = () =>
  (require("./screens/D8DonationCertificateScreen") as typeof import("./screens/D8DonationCertificateScreen")).D8DonationCertificateScreen;
const D7DonationHistoryScreen = () =>
  (require("./screens/D7DonationHistoryScreen") as typeof import("./screens/D7DonationHistoryScreen")).D7DonationHistoryScreen;
const D6ImpactReportScreen = () =>
  (require("./screens/D6ImpactReportScreen") as typeof import("./screens/D6ImpactReportScreen")).D6ImpactReportScreen;
const D4DonationSuccessScreen = () =>
  (require("./screens/D4DonationSuccessScreen") as typeof import("./screens/D4DonationSuccessScreen")).D4DonationSuccessScreen;
const D3DonationConfirmationScreen = () =>
  (require("./screens/D3DonationConfirmationScreen") as typeof import("./screens/D3DonationConfirmationScreen")).D3DonationConfirmationScreen;
const D1DonateScreen = () =>
  (require("./screens/D1DonateScreen") as typeof import("./screens/D1DonateScreen")).D1DonateScreen;
const D2PaymentMethodScreen = () =>
  (require("./screens/D2PaymentMethodScreen") as typeof import("./screens/D2PaymentMethodScreen")).D2PaymentMethodScreen;
const D5CampaignUpdatesScreen = () =>
  (require("./screens/D5CampaignUpdatesScreen") as typeof import("./screens/D5CampaignUpdatesScreen")).D5CampaignUpdatesScreen;
const Frame2CampaignDetailScreen = () =>
  (require("./screens/Frame2CampaignDetailScreen") as typeof import("./screens/Frame2CampaignDetailScreen")).Frame2CampaignDetailScreen;
const Frame1FundraisingCampaignsScreen = () =>
  (require("./screens/Frame1FundraisingCampaignsScreen") as typeof import("./screens/Frame1FundraisingCampaignsScreen")).Frame1FundraisingCampaignsScreen;
const Frame3TopDonorsScreen = () =>
  (require("./screens/Frame3TopDonorsScreen") as typeof import("./screens/Frame3TopDonorsScreen")).Frame3TopDonorsScreen;
const AnimatedLogo1Screen = () => AnimatedLogo1ScreenView;
const AnimatedLogo2Screen = () => AnimatedLogo2ScreenView;
const AnimatedLogo3Screen = () => AnimatedLogo3ScreenView;
const AnimatedLogo4Screen = () => AnimatedLogo4ScreenView;
const AnimatedLogo5Screen = () => AnimatedLogo5ScreenView;
const Frame5PollutionWasteTypeScreen = () =>
  (require("./screens/Frame5PollutionWasteTypeScreen") as typeof import("./screens/Frame5PollutionWasteTypeScreen")).Frame5PollutionWasteTypeScreen;
const Frame4PollutionSeverityScreen = () =>
  (require("./screens/Frame4PollutionSeverityScreen") as typeof import("./screens/Frame4PollutionSeverityScreen")).Frame4PollutionSeverityScreen;
const Frame3PollutionSelectLocationScreen = () =>
  (require("./screens/Frame3PollutionSelectLocationScreen") as typeof import("./screens/Frame3PollutionSelectLocationScreen")).Frame3PollutionSelectLocationScreen;
const Frame2PollutionAddPhotoScreen = () =>
  (require("./screens/Frame2PollutionAddPhotoScreen") as typeof import("./screens/Frame2PollutionAddPhotoScreen")).Frame2PollutionAddPhotoScreen;
const Frame6PollutionMoreDetailScreen = () =>
  (require("./screens/Frame6PollutionMoreDetailScreen") as typeof import("./screens/Frame6PollutionMoreDetailScreen")).Frame6PollutionMoreDetailScreen;
const Frame8PollutionSubmittedScreen = () =>
  (require("./screens/Frame8PollutionSubmittedScreen") as typeof import("./screens/Frame8PollutionSubmittedScreen")).Frame8PollutionSubmittedScreen;
const Frame7PollutionReviewScreen = () =>
  (require("./screens/Frame7PollutionReviewScreen") as typeof import("./screens/Frame7PollutionReviewScreen")).Frame7PollutionReviewScreen;
const Frame16ReportStatusTrackerScreen = () =>
  (require("./screens/Frame16ReportStatusTrackerScreen") as typeof import("./screens/Frame16ReportStatusTrackerScreen")).Frame16ReportStatusTrackerScreen;
const Frame11RareSpeciesTypeScreen = () =>
  (require("./screens/Frame11RareSpeciesTypeScreen") as typeof import("./screens/Frame11RareSpeciesTypeScreen")).Frame11RareSpeciesTypeScreen;
const Frame13RareSpeciesReviewScreen = () =>
  (require("./screens/Frame13RareSpeciesReviewScreen") as typeof import("./screens/Frame13RareSpeciesReviewScreen")).Frame13RareSpeciesReviewScreen;
const Frame12RareSpeciesLocationScreen = () =>
  (require("./screens/Frame12RareSpeciesLocationScreen") as typeof import("./screens/Frame12RareSpeciesLocationScreen")).Frame12RareSpeciesLocationScreen;
const Frame10RareSpeciesPhotoScreen = () =>
  (require("./screens/Frame10RareSpeciesPhotoScreen") as typeof import("./screens/Frame10RareSpeciesPhotoScreen")).Frame10RareSpeciesPhotoScreen;
const Frame15NotificationDetailScreen = () =>
  (require("./screens/Frame15NotificationDetailScreen") as typeof import("./screens/Frame15NotificationDetailScreen")).Frame15NotificationDetailScreen;
const Frame14NotificationInboxScreen = () =>
  (require("./screens/Frame14NotificationInboxScreen") as typeof import("./screens/Frame14NotificationInboxScreen")).Frame14NotificationInboxScreen;
const Frame9MyReportHistoryScreen = () =>
  (require("./screens/Frame9MyReportHistoryScreen") as typeof import("./screens/Frame9MyReportHistoryScreen")).Frame9MyReportHistoryScreen;
const Frame1ReportTypeScreen = () => Frame1ReportTypeScreenView;
const Frame20ReportResolvedImpactScreen = () =>
  (require("./screens/Frame20ReportResolvedImpactScreen") as typeof import("./screens/Frame20ReportResolvedImpactScreen")).Frame20ReportResolvedImpactScreen;
const Frame17EditReportScreen = () =>
  (require("./screens/Frame17EditReportScreen") as typeof import("./screens/Frame17EditReportScreen")).Frame17EditReportScreen;
const Frame19AddFollowUpEvidenceScreen = () =>
  (require("./screens/Frame19AddFollowUpEvidenceScreen") as typeof import("./screens/Frame19AddFollowUpEvidenceScreen")).Frame19AddFollowUpEvidenceScreen;
const Q20Screen = () => Q20ScreenView;
const Q3Screen = () =>
  (require("./screens/Q3Screen") as typeof import("./screens/Q3Screen")).Q3Screen;
const Q2Screen = () =>
  (require("./screens/Q2Screen") as typeof import("./screens/Q2Screen")).Q2Screen;
const Q7Screen = () =>
  (require("./screens/Q7Screen") as typeof import("./screens/Q7Screen")).Q7Screen;
const Q21Screen = () =>
  (require("./screens/Q21Screen") as typeof import("./screens/Q21Screen")).Q21Screen;
const Q31Screen = () =>
  (require("./screens/Q31Screen") as typeof import("./screens/Q31Screen")).Q31Screen;
const Q22Screen = () =>
  (require("./screens/Q22Screen") as typeof import("./screens/Q22Screen")).Q22Screen;
const Q45Screen = () =>
  (require("./screens/Q45Screen") as typeof import("./screens/Q45Screen")).Q45Screen;
const Q15Screen = () =>
  (require("./screens/Q15Screen") as typeof import("./screens/Q15Screen")).Q15Screen;
const Q14Screen = () =>
  (require("./screens/Q14Screen") as typeof import("./screens/Q14Screen")).Q14Screen;
const Q10Screen = () =>
  (require("./screens/Q10Screen") as typeof import("./screens/Q10Screen")).Q10Screen;
const Q34Screen = () =>
  (require("./screens/Q34Screen") as typeof import("./screens/Q34Screen")).Q34Screen;
const Q35Screen = () =>
  (require("./screens/Q35Screen") as typeof import("./screens/Q35Screen")).Q35Screen;
const Q27Screen = () =>
  (require("./screens/Q27Screen") as typeof import("./screens/Q27Screen")).Q27Screen;
const Q28Screen = () =>
  (require("./screens/Q28Screen") as typeof import("./screens/Q28Screen")).Q28Screen;
const Q36Screen = () =>
  (require("./screens/Q36Screen") as typeof import("./screens/Q36Screen")).Q36Screen;
const Q26Screen = () =>
  (require("./screens/Q26Screen") as typeof import("./screens/Q26Screen")).Q26Screen;
const Q37Screen = () =>
  (require("./screens/Q37Screen") as typeof import("./screens/Q37Screen")).Q37Screen;
const Q38Screen = () =>
  (require("./screens/Q38Screen") as typeof import("./screens/Q38Screen")).Q38Screen;
const Q40Screen = () =>
  (require("./screens/Q40Screen") as typeof import("./screens/Q40Screen")).Q40Screen;
const Q39Screen = () =>
  (require("./screens/Q39Screen") as typeof import("./screens/Q39Screen")).Q39Screen;
const Q41Screen = () =>
  (require("./screens/Q41Screen") as typeof import("./screens/Q41Screen")).Q41Screen;
const Q42Screen = () =>
  (require("./screens/Q42Screen") as typeof import("./screens/Q42Screen")).Q42Screen;
const Q43Screen = () =>
  (require("./screens/Q43Screen") as typeof import("./screens/Q43Screen")).Q43Screen;
const Q44Screen = () =>
  (require("./screens/Q44Screen") as typeof import("./screens/Q44Screen")).Q44Screen;

const EventDonateScreen = () =>
  (require("./screens/EventDonateScreen") as typeof import("./screens/EventDonateScreen")).EventDonateScreen;
const MyDonationsScreen = () =>
  (require("./MyDonations") as typeof import("./MyDonations")).MyDonationsScreen;
const DonationCampaignsScreen = () =>
  (require("./DonationCampaigns") as typeof import("./DonationCampaigns")).DonationCampaignsScreen;
const EventDonationsScreen = () =>
  (require("./screens/EventDonationsScreen") as typeof import("./screens/EventDonationsScreen")).EventDonationsScreen;
const AdminAnnouncementScreen = () =>
  (require("./screens/AdminAnnouncementScreen") as typeof import("./screens/AdminAnnouncementScreen")).AdminAnnouncementScreen;
const AdminUsersScreen = () =>
  (require("./screens/AdminUsersScreen") as typeof import("./screens/AdminUsersScreen")).AdminUsersScreen;
const AdminUserDetailScreen = () =>
  (require("./screens/AdminUserDetailScreen") as typeof import("./screens/AdminUserDetailScreen")).AdminUserDetailScreen;

// The IDs are the original High-Fidelity frame IDs, except the event donation screens and the admin announcement and user screens added after the design.
export const frames = {
  "101:2769": Frame01UiCommunityFeedScreen,
  "105:2895": Frame02UiPostDetailsScreen,
  "115:422": Frame03UiCreatePostScreen,
  "115:2686": Frame05UiGroupsOrganizationsScreen,
  "119:3037": Frame06UiOrganizationDetailScreen,
  "666:2965": Frame04UiSearchResultsScreen,
  "666:3173": Frame09UiShareActivityScreen,
  "666:3366": Frame07UiOrganizationMembersScreen,
  "666:4125": Frame08UiPublicProfileScreen,
  "218:2549": Frame12UiAchievementsBadgesScreen,
  "238:299": Frame14UiLeaderboardScreen,
  "240:442": Frame16UiLevelsRewardsScreen,
  "263:2756": Frame15UiPointsHistoryScreen,
  "666:4366": Frame11UiEditProfileScreen,
  "666:3592": Frame10UiMyProfileEcoImpactScreen,
  "670:4529": Frame13UiBadgeDetailsScreen,
  "670:4692": Frame17UiRedeemRewardScreen,
  "670:5000": Frame18UiDailyMissionScreen,
  "670:5193": Frame19UiLevelUpScreen,
  "244:550": Frame20UiKnowledgeHubScreen,
  "263:2582": Frame21UiWasteSortingGuideScreen,
  "269:124": Frame22UiWasteItemDetailScreen,
  "272:204": Frame23UiSpeciesLibraryScreen,
  "274:297": Frame24UiSpeciesDetailScreen,
  "682:5379": Frame25UiGreenLivingTipsScreen,
  "682:5569": Frame26UiGuideDetailScreen,
  "682:5716": Frame27UiSortingQuizScreen,
  "258:516": EventsSearchFilterScreen,
  "564:500": OrganizerFilterScreen,
  "258:614": EventCalendarScreen,
  "258:735": EventDetailScreen,
  "258:792": EventRegistrationScreen,
  "258:842": EventChecklistScreen,
  "258:906": MyEventScreen,
  "258:1078": EventGroupChatScreen,
  "258:1135": EventCheckInScreen,
  "258:1177": EventCheckInCompletedScreen,
  "258:1450": EventCertificateScreen,
  "258:1500": EventFeedbackScreen,
  "258:426": EventsHomeScreen,
  "258:978": EventParticipantsScreen,
  "1356:3049": EventRecapScreen,
  "258:1226": CreateEventStep1Screen,
  "258:1279": CreateEventStep2Screen,
  "700:264": CreateEventStep4Screen,
  "258:1389": EventManageScreen,
  "564:290": EventHomeCtvScreen,
  "564:441": EditEventScreen,
  "708:684": CreateEventStep3Screen,
  "1356:310": PostingEventRecapScreen,
  "1356:347": ApproveParticipantsScreen,
  "event-donate": EventDonateScreen,
  "event-donations": EventDonationsScreen,
  "donation-campaigns": DonationCampaignsScreen,
  "my-event-donations": MyDonationsScreen,
  "311:488": Frame2CommunityDashboardScreen,
  "311:1093": Frame8HeatmapDataOverviewScreen,
  "311:1159": Frame9CampaignImpactStatsScreen,
  "311:1280": Frame10EcoImpactMetricsScreen,
  "311:1412": Frame11EcoHistoryLogScreen,
  "311:1506": Frame12ExportShareScreen,
  "311:579": Frame3AreaRankingsScreen,
  "311:716": Frame4TimeTrendsAnalyticsScreen,
  "311:771": Frame5WasteCompositionScreen,
  "311:869": Frame6AreaComparisonScreen,
  "311:942": Frame7AreaDetailsMetricsScreen,
  "1581:1986": D8DonationCertificateScreen,
  "1581:1920": D7DonationHistoryScreen,
  "1581:1860": D6ImpactReportScreen,
  "1581:1764": D4DonationSuccessScreen,
  "1581:1711": D3DonationConfirmationScreen,
  "1581:1601": D1DonateScreen,
  "1581:1655": D2PaymentMethodScreen,
  "1581:1806": D5CampaignUpdatesScreen,
  "1581:1458": Frame2CampaignDetailScreen,
  "1581:1359": Frame1FundraisingCampaignsScreen,
  "1581:1516": Frame3TopDonorsScreen,
  "949:246": AnimatedLogo1Screen,
  "949:253": AnimatedLogo2Screen,
  "949:260": AnimatedLogo3Screen,
  "949:267": AnimatedLogo4Screen,
  "949:276": AnimatedLogo5Screen,
  "230:1285": Frame5PollutionWasteTypeScreen,
  "230:1261": Frame4PollutionSeverityScreen,
  "230:1237": Frame3PollutionSelectLocationScreen,
  "230:1213": Frame2PollutionAddPhotoScreen,
  "230:1333": Frame6PollutionMoreDetailScreen,
  "230:1402": Frame8PollutionSubmittedScreen,
  "230:1425": Frame7PollutionReviewScreen,
  "1249:216": Frame16ReportStatusTrackerScreen,
  "230:2029": Frame11RareSpeciesTypeScreen,
  "230:2098": Frame13RareSpeciesReviewScreen,
  "230:2121": Frame12RareSpeciesLocationScreen,
  "230:1356": Frame10RareSpeciesPhotoScreen,
  "230:2052": Frame15NotificationDetailScreen,
  "230:2075": Frame14NotificationInboxScreen,
  "230:1379": Frame9MyReportHistoryScreen,
  "230:1093": Frame1ReportTypeScreen,
  "1253:517": Frame20ReportResolvedImpactScreen,
  "1253:343": Frame17EditReportScreen,
  "1253:427": Frame19AddFollowUpEvidenceScreen,
  "403:2759": Q20Screen,
  "292:3681": Q3Screen,
  "292:3312": Q2Screen,
  "292:3829": Q7Screen,
  "403:2866": Q21Screen,
  "562:828": Q31Screen,
  "403:3026": Q22Screen,
  "1358:343": Q45Screen,
  "292:4283": Q15Screen,
  "292:4198": Q14Screen,
  "292:4022": Q10Screen,
  "605:523": Q34Screen,
  "614:766": Q35Screen,
  "689:327": Q27Screen,
  "689:426": Q28Screen,
  "692:477": Q36Screen,
  "692:816": Q26Screen,
  "722:6967": Q37Screen,
  "admin-announcement": AdminAnnouncementScreen,
  "admin-users": AdminUsersScreen,
  "admin-user": AdminUserDetailScreen,
  "1335:4001": Q38Screen,
  "1335:4104": Q40Screen,
  "1335:4347": Q39Screen,
  "1335:4216": Q41Screen,
  "1335:4425": Q42Screen,
  "1335:4572": Q43Screen,
  "1335:4756": Q44Screen,
} as const;
