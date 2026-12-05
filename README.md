# resolutions

Make a resolution public. Other people join the same one. Everyone checks in, and everyone can see who did.

Most resolutions are private, so nobody notices when they stop. Here a resolution has a start date, an end date and a list of members, and each member's week is visible to the rest.

**Status:** early. The core loop works; reminders are not built yet. See [docs/V2.md](docs/V2.md).

## How it works

- A resolution has a title, a category, a weekly target (for example 3 times a week), a length of 30, 60 or 90 days, and a start date.
- Anyone can join until 7 days after the start date.
- Members check in once a day, same day only, with an optional one-line note.
- Streaks count weeks, not days. A week is hit when check-ins reach the target. One missed week per 30 days is forgiven.
- A resolution appears in Explore once it has 3 members. Before that it is reachable by its link.
- A profile is a track record: what someone is doing now, what they finished, and how many weeks they hit.

The rules live in two places: [`src/lib/week.ts`](src/lib/week.ts) for dates and streaks, and [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql) for what the database allows.

## Stack

- [Next.js](https://nextjs.org) (App Router) and Tailwind CSS. Pages render in the browser and talk to the database directly.
- [Supabase](https://supabase.com) for Postgres, sign-in and row-level security. There is no separate backend.
- Installable as a web app: a manifest and a small service worker.

## Run it locally

You need Node 22 or later and a free Supabase project.

1. Create a project at [supabase.com](https://supabase.com).
2. In the SQL editor, run the contents of `supabase/migrations/0001_init.sql`.
3. Copy `.env.example` to `.env.local` and fill in the project URL and anon key (Project Settings, then API).
4. Sign-in: email links work out of the box. For Google, enable the Google provider under Authentication, then Providers.
5. Under Authentication, then URL Configuration, add `http://localhost:3000/login` as a redirect URL.
6. Install and start:

```bash
npm install
npm run dev
```

## Demo data

`supabase/seed.sql` adds 14 demo people, 6 resolutions and some check-ins, with dates relative to today. Run it in the SQL editor. The demo people are not real and cannot sign in. Run `supabase/seed_remove.sql` to delete them, and do so before a public launch.

## Deploy

Any host that runs Next.js works. On [Vercel](https://vercel.com): import the repository, add the two environment variables, deploy, then add `https://YOUR-DOMAIN/login` to the Supabase redirect URLs.

## Checks

```bash
npm test          # streak and date rules
npm run typecheck
npm run lint
npm run build
```

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Ideas outside the current scope go in [docs/V2.md](docs/V2.md).

## Licence

[AGPL-3.0-or-later](LICENSE). If you run a modified version as a service, you must publish your changes.
