# Shake It Up

A personal cocktail journal for **Shake It Up: Delicious cocktails inspired by the music of Taylor Swift**, published by Welbeck (ISBN 9781035419869).

Browse the collection, log every time you make a cocktail, add ratings and notes, save photos, keep favorites, and track the ingredients on your bar cart. Each recipe can have its exact suggested-listening song and YouTube or Apple Music links.

## Run locally

Use Node.js **24**. The local journal runs on built-in Node APIs; the Vercel deployment uses the official Neon serverless driver.

```sh
npm run dev
```

Open `http://127.0.0.1:3000`. The development server binds to loopback and uses a local-only identity. SQLite data and photos stay in the ignored `.local-data/` directory. Restart after source edits to rebuild. Set `SHAKE_PORT` to use another port.

```sh
npm test
npm run build
npm run validate
```

## Deploy on Vercel

1. In [Vercel New Project](https://vercel.com/new), import `rheasacheti/shake-it-up`. Connecting your GitHub account is separate from importing this particular repository.
2. Keep the settings supplied by `vercel.json`: Framework **Other**, Build Command `npm run build:vercel`, Output Directory `public`, and Node.js **24.x**.
3. Add the environment variable `JOURNAL_PASSWORD`: a unique private passphrase of **at least 12 characters**. Set this in Vercel, never in a committed file.
4. Deploy the project. In the project's **Storage** tab, connect **Neon Postgres**. Use its integration to set `DATABASE_URL` (the app also accepts `POSTGRES_URL`).
5. **Redeploy** after connecting the database. The build applies the checked-in migrations, then the journal is ready. Open the deployment and unlock it with your passphrase.

No Apple developer configuration is needed for YouTube. Each recipe still needs its exact song title and a specific YouTube video link from your chosen recording.

The Vercel version stores journal records and photos in Postgres, so they survive deployments and work across your devices. Photos are capped at **4 MB** to fit Vercel Function payload limits. This is intended for a personal journal; large photo collections would benefit from a separate object store.

Vercel uses an HTTP-only, Secure, SameSite session cookie; the journal has one owner passphrase. Login attempts are rate limited in the database. External requests cannot assert the trusted identity header. Optional `SESSION_SECRET` provides an independent cookie signing secret.

The Vercel API lives in `api/index.js` and `server/`. Its authentication and routing tests run locally with real SQLite and the same storage interface; live Neon connectivity and a Vercel deployment still require your account setup.

If storage or the passphrase is missing, the site gives setup instructions and never silently writes temporary data. After this initial project import, pushes to `main` trigger Vercel deployments.

## Faithful to the book

- The catalogue includes **65 title/page entries** from [the Ingram Syndetics contents listing at Better World Books](https://www.betterworldbooks.com/product/detail/shake-it-up-delicious-cocktails-inspired-by-the-music-of-taylor-swift-9781035419869). The original ten publisher-confirmed names and IDs remain stable. The source has a garbled conjunction in the page 120 title; that raw entry is explicitly flagged for checking and can be corrected from the book.
- Ingredient quantities, methods, and suggested-listening pairings are not available in the contents listing. Those fields remain empty until readable recipe pages are supplied. No recipe or song mapping is inferred from a cocktail name or a generic classic recipe. Page numbers are imported from the online contents.
- “Add from my book” and “Add book details” require a page reference and explicit confirmation. Existing titles are preserved; the flagged unclear title can be corrected after checking its page. Newly catalogued titles are matched to existing personal entries without changing IDs referenced by journal entries or favorites.
- You can log a cocktail and add photos while following the physical book. Adding a photo to an existing pour never creates a second pour.
- Bar-cart matching compares ingredient names, ignoring case, whitespace, and accents. It does not infer substitutes or sufficient quantities.

## YouTube playback

YouTube is the default provider. Add a specific YouTube song/video link to the book pairing, then log a pour or upload a photo. The app uses the official IFrame Player API with a visible player, standard controls, an origin parameter, and privacy-enhanced embedding. It requires no developer token or Premium subscription. The song title and chosen recording still come from your book; the app does not guess a video.

Settings let you choose YouTube or Apple Music. If the preferred provider has no link for a recipe, the other saved link is used. Browser autoplay restrictions can require a tap inside the player. Unavailable or embedding-restricted videos offer an “Open in YouTube” link. The player stays at least 200 pixels tall and is never hidden while playing.

See [YouTube’s official IFrame API](https://developers.google.com/youtube/iframe_api_reference). Playback still needs a real-browser test.

## Apple Music

MusicKit JS v3 handles Apple authorization and playback in the browser. Configure either:

1. `APPLE_MUSIC_DEVELOPER_TOKEN`, a valid signed developer token; or
2. `APPLE_TEAM_ID`, `APPLE_KEY_ID`, and `APPLE_MUSIC_PRIVATE_KEY` (the MusicKit-enabled `.p8` signing key). The server uses these to mint one-hour ES256 developer tokens.

For local development, copy `.env.example` to `.env` and fill in the appropriate values. For hosted deployment, use encrypted runtime environment variables. Never commit the private key or a real `.env` file. Developer tokens are passed to MusicKit as Apple requires; private signing keys are never sent to the client.

See [Apple's MusicKit guide](https://developer.apple.com/musickit/) and [MusicKit on the Web](https://js-cdn.music.apple.com/musickit/v3/docs/).

Full-song playback requires user authorization and an active Apple Music subscription. Pair a recipe with a specific song URL, preserving the intended recording. Apple Music album URLs must include the song's `i` parameter.

After a successful journal or photo save, the app attempts to play the paired song when automatic playback is enabled. A browser gesture restriction, failed playback, missing setup, or unavailable subscription cannot roll back or repeat the saved entry. A visible player provides another Play button and YouTube or Apple Music links. Without developer setup, the app accurately shows that setup is needed.

Live playback still needs verification with a configured Apple developer account and an authorized subscriber.

## Shared API and optional Worker hosting

- `public/`: responsive, accessible browser UI. Glass illustrations are decorative placeholders; uploaded photos replace them.
- `worker/index.js`: Cloudflare Worker HTTP API, authorization, validation, media serving, and MusicKit token endpoint.
- `worker/catalog.js`: book metadata and sourced catalogue title/page metadata.
- `drizzle/`: ordered, schema-only D1 migrations.
- `scripts/build.mjs`: embeds browser assets in a standalone Worker and packages migrations. No bundler needed.
- `scripts/local-storage.mjs`: Node SQLite and file adapters used only by local development and tests.
- `tests/journal.test.mjs`: integration tests using real SQLite.

The optional Worker hosting configuration uses the `DB` D1 binding and `BUCKET` R2 binding in `.openai/hosting.json`. The hosting platform provisions these and applies the migrations during deployment. This Worker hosting option starts owner-private and receives a platform-authenticated visitor ID. The Vercel adapter instead verifies the signed journal session and sets a fixed owner identity itself. Every record and photo query is scoped to the resulting owner.

Mutation endpoints require a same-origin request. SQL queries use bound parameters. Uploads are bounded to 4 MB and checked for JPEG, PNG, or WebP signatures. Every pour and photo uses a stable operation ID for retries. Notes and book details are escaped in the browser. Photo deletion is scoped to the signed-in owner. Journal/photo data and Apple account tokens are never written to this repository.

## Validation

Integration tests cover account isolation, unauthenticated access, cross-origin writes, idempotent logging, photo attachment without double counting, private media, invalid uploads and dates, recipe confirmation, safe song links, ingredient/favorite persistence, deletion, failed-write cleanup, and ES256 token verification.

All 23 backend tests pass. Browser QA and live Vercel/Neon connectivity were unavailable in the build environment. Real YouTube playback and Apple Music authorization need a browser test after configuration.

This is an unofficial personal companion, unaffiliated with Taylor Swift or the publisher. Recipes remain attributed to the book.
