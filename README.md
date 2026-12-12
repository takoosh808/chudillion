# Chudillion

A daily chud trivia game. Each day has seven rarity questions about burger chains: the rarer your answer, the bigger the treat (10 to 200 calories) you feed your Buddy. Three trivia questions pay cash, which you spend at the end on food or hats and shirts for your Buddy. Your order goes on the shared Wall. It's an unofficial fan project, not affiliated with any restaurant brand.

The game's vocabulary is defined in [GLOSSARY.md](GLOSSARY.md).

## Run it

```sh
npm install
cp .env.example .env.local   # optional locally
npm run dev                  # http://localhost:3000
npm test                     # answer matching and game rules
npm run check:content        # validate content/days/*.json
```

## How it's built

- **A run needs no database, accounts and the Wall do.** Signing in is optional: a guest's wallet and Buddy live in a signed cookie (`lib/auth.ts`), and signing up carries them into the account. Guest orders are not posted to the Wall; guests see a leaderboard of the top scores instead. Each run lives in an HMAC-signed cookie (`lib/session.ts`) and answers are graded on the server against `content/days/YYYY-MM-DD.json`, which is never sent to the browser. Accounts (`lib/players.ts`, `lib/auth.ts`) keep the wallet and Buddy in Supabase; passwords are salted scrypt hashes, with a lockout after 5 wrong tries. There is no password reset (no emails are collected). Each account can finish a Day once, enforced in the database.
- **The Wall and accounts use Supabase.** The Wall uses Supabase over its REST API (`lib/wall.ts`, schema in `supabase/schema.sql`). Reads go through `/api/wall`, which the CDN caches for 10 seconds and serves stale for up to 5 minutes. If Supabase fails, the Wall degrades without breaking the game.
- **Game rules** live in the pure state machine `lib/run.ts`, and answer matching (aliases plus one-typo tolerance) in `lib/match.ts`.

## Deploying (Vercel + Supabase)

1. Create a Supabase project and run `supabase/schema.sql` in its SQL editor (it creates both the `orders` and `players` tables).
2. In Vercel, set `RUN_SECRET`, `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.
3. Add a Vercel WAF rate limit on `/api/run` and `/api/order` (per IP).
4. Keep at least 7 days of content ahead of today. `npm run check:content` warns when it runs low.

## Known limits

"One run per device per day" is best-effort. Clearing cookies starts a fresh run, which is fine for a for-fun leaderboard-free game.
