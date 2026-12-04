## Database

The current schema has 37 migrations. Organizer recaps may include a measured headcount and restored area in square metres. Unrecorded values stay null, including for older recaps. Events can link to a published pledge campaign. The organizer can change or clear the link. The event detail page opens that campaign, and saving a pledge records a private commitment. The rollback test in [event_pledges.sql](../tests/sql/event_pledges.sql) exercises ownership, removing the link and rejecting unpublished campaigns. The event team directory returns shared display names and activity roles to the organizer and approved participants. Contact details remain in the private registration records.

The sixteen public field guides include Vietnamese titles, summaries and descriptions alongside the original English copy. Both editions use the same guide slug, source and scientific name. The project also publishes bilingual group descriptions, field notes, editorial replies and pledge board updates. An entry with an untranslated field falls back to its original copy. Member posts and personal notes keep the author’s wording.

The versioned SQL in `migrations/` follows the hosted Ocean Project history. On 26 November 2026 the first fourteen version/name pairs and their statements were compared to `supabase_migrations.schema_migrations`. The group directory, report review and private photo migrations were subsequently tested in rollback transactions and applied individually.

On a **fresh, empty Supabase database** run `bootstrap.sql` once before replaying the migrations in version order. It defines the five original tables that predate hosted migration tracking. Supabase supplies the Auth and Storage schemas. On an existing database, compare the remote history first. Historical drafts are in `legacy/`, and `schema.sql` is the earlier snapshot.

On 27 November 2026 all twenty-one local migrations matched the hosted versions, names and normalized SQL. The latest changes cover event capacity and activity, private volunteer applications and training, learning credits, opt-in rankings and private timing for daily post support. Donation receipts and pending pledges are scoped to their owner.

Thirteen regression scripts run as the migration role inside transactions that roll back their fixtures. The suite covers ownership, moderation, capacity, training, learning, daily support, badge eligibility, public map consent, campaign pledges, event campaign links, recorded weights and private packing checklists. [SQL tests](../tests/sql) · [Application verification](../../docs/implementation/VERIFICATION.md)

Published events and network weights exclude the exact example records from the historical installer. `measured_waste_by_day` combines recorded daily weigh-ins and the latest measured organizer recap per event. A network weigh-in takes precedence for the same UTC date. Unsorted recap mass remains unclassified.

Packing items are private to a member and event. Each selection is stored independently so edits to different items can be made from two devices. Guests keep a checklist on the current device. [Isolation and retry test](../tests/sql/packing_items.sql)

A reviewed public pin uses the observation’s local calendar date when the report includes one. The timestamp and the author’s precise coordinates stay with the private report. Older free-text dates use the submission day on the public map. [Public pin test](../tests/sql/published_map.sql)
