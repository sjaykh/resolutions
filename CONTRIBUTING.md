# Contributing

Thanks for wanting to improve this.

## Before you write code

- For anything larger than a small fix, open an issue first and describe the change.
- Version 1 has a fixed scope. New features go on the list in [docs/V2.md](docs/V2.md) as a pull request to that file, with one or two lines on why.

## Ground rules

- **Accountability rules are product decisions.** Changes to the weekly target, forgiveness, the join window, same-day check-ins or the 3-member threshold need an issue and agreement before a pull request.
- **The database enforces the rules.** Anything the app prevents must also be prevented by a row-level security policy, because anyone can call the database directly with the public key.
- **Schema changes are new migration files.** Do not edit a migration that has been merged.
- **Check-ins are public by design.** Do not add anything that collects private data without discussing it first.

## Making a change

1. Fork, then create a branch.
2. Follow the README to run the app against your own Supabase project.
3. Run `npm test`, `npm run typecheck`, `npm run lint` and `npm run build`.
4. Open a pull request that says what changed and how you tested it. Include a screenshot for visual changes.

## Design

- Dark ground, off-white text. Lime is the only colour used for actions.
- Each category has a deep fill for cards and a light shade for labels, defined in `src/lib/types.ts`.
- Headings use Bricolage Grotesque; body text uses DM Sans.
- Touch targets are at least 44px tall.

## Licence

By contributing you agree that your work is released under AGPL-3.0-or-later.
