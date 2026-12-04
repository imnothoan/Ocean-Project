# Database design

The phone app stores field reports and their evidence, published map pins, sourced coastal observations, events, team conversations, pledges and community activity in Supabase. A measured zero is recorded as zero. An organizer can publish a recap with unknown weight, headcount or area. [Field measurements](../../frontend/src/features/design/impactMeasurements.ts) · [Versioned migrations](../../supabase/migrations)

Registration records contain private contact details. The team directory gives organizers and approved members access to shared display names and activity roles for their event. The conversation reads dated messages for that event. [Directory](../../supabase/migrations/20261203004645_event_team_directory.sql) · [Access checks](../../backend/tests/sql/event_team.sql)

The classroom project has all 36 versioned migrations. The setup guide explains how to build a fresh database from the bootstrap and replay the history. [Database setup](../../supabase/README.md) · [Verification](VERIFICATION.md)

## Original prototype

The original `supabase/schema.sql` exposed these tables through Supabase REST.

- `reports`
- `events`
- `event_registrations`
- `donations`
- `impact_metrics`

The original prototype allowed public reads and inserts. The versioned migrations introduced ownership and row policies for reports, registrations and pledges.

Work listed at the prototype handoff included the following items.

- Supabase Auth user profile relation
- Storage bucket and upload policies for report evidence
- Donation payment provider/webhook
- Admin-only review policies
- Per-user ownership and audit history
