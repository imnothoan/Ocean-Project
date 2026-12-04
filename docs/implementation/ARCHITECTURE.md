# Phone app architecture

`npm run phone` starts Expo SDK 58 and the Express API on the laptop. Expo Go loads the React Native app over Wi-Fi. Express uses the classroom Supabase project `eennwumflulpfhcfzupe` for authentication, PostgreSQL and file storage. [Start the app](../../README.md) · [Phone launcher](../../scripts/phone.mjs)

## Screens and navigation

The Expo entry point opens `DesignApp`. Its frame registry maps Figma node IDs to phone screens. The five main tabs share one bottom bar. The map retains its camera position when the user visits another tab. Content transitions respect the phone’s Reduce Motion setting. [App entry point](../../frontend/App.tsx) · [Frame registry](../../frontend/src/features/design/frames.ts) · [Tab scenes](../../frontend/src/features/design/PhoneTabScenes.tsx)

## Member data

The phone sends its Supabase access token to Express. The hosted API passes the caller’s token and a publishable project key to Auth, PostgREST and Storage. Row-level security determines which records and files each member may access. The app refreshes expired sessions and supports guest access to published information. [Phone API client](../../frontend/src/lib/api.ts) · [Hosted API](../../backend/src/hosted/app.ts) · [Database migrations](../../supabase/migrations)

Phone integration tests use temporary accounts and data. The iPhone simulator runs the API against isolated Supabase Auth, PostgREST and Storage. A separate PostgreSQL backend mode is also available for local development and regression tests. [Backend setup](../../backend/README.md) · [Device verification](VERIFICATION.md)
