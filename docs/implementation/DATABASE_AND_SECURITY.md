# Database and security

The classroom app uses Supabase Auth and row-level security. Members own their report evidence, profile photo, checklist and pledge history. Organizers review registrations. Approved participants can read their event’s team directory and conversation. Registration emails and phone numbers stay in the registration table. [Current database setup](../../supabase/README.md) · [Role tests](../../backend/tests/sql/event_team.sql)

On 3 December 2026, the repository and hosted project matched on the version, name and normalized SQL of all 37 migrations. Thirteen SQL regression scripts passed in an isolated PostgreSQL database. File upload, membership and pledge flows exercised Supabase Auth, PostgREST and Storage. [Verification](VERIFICATION.md) · [SQL tests](../../backend/tests/sql)

## Original prototype notes

### Local migration source

- Canonical prototype schema: `supabase/schema.sql`
- Incremental hardening migration: `supabase/migrations/20261114000000_secure_reports.sql`

The migration adds owner-scoped report/evidence/history/notification access, a private evidence bucket, and authenticated-only event registration and donation writes. Remote application is **UNVERIFIED** in this workspace.

## Client rules

- Expo receives only the public Supabase URL and publishable/anon key through environment variables.
- Service-role keys, secret keys, and database passwords must remain server-side or in the Supabase dashboard.
- Report, event registration, and donation operations require an authenticated Supabase session.
- Donation notes are persisted with a 500-character database constraint and are written only during final confirmation.
- Event registrations expose a pending/approved/rejected status; only the owning event organizer can read all registrations or change that status.
- Report owners can update their own report details; the corresponding RLS update policy is applied remotely.

### Verification at the original handoff

At the original handoff, verification covered local SQL. Current role and Storage checks are linked above.
