# Shake It Up

A personal cocktail journal: save recipes, ingredients, photos, tasting notes, and a soundtrack for every pour.

The starting collection is ready when the site opens. New drinks go in **Others**. Matching names or complete ingredient quantities are combined with the existing cocktail; alternate names appear in its notes. You can also explicitly link a new name to an existing drink. Each dated pour can be removed individually, and Undo latest removes only the most recent pour. Cocktails you add to Others can be deleted from their details or edit screen. A confirmation explains that their saved pours, photos, notes, and favorite are deleted as well; the starting collection remains available.

## Development

Requires Node 24. Run `npm install`, then `npm run dev`. The local helper listens only on `127.0.0.1:3000` and stores its development journal locally. `npm test` covers persistence, duplicate handling, individual deletion, uploads, session isolation, and legacy migration. `npm run build && npm run validate` checks the packaged Worker and assets.

## Vercel

Import this GitHub repository into Vercel. Connect Neon Postgres in Storage and redeploy; `DATABASE_URL` or `POSTGRES_URL` supplies the connection string. The build applies the checked-in SQL migrations in order. Subsequent pushes to `main` deploy automatically.

No password is required. A random, HttpOnly, Secure, SameSite cookie identifies a private journal for each browser. Only a hash of this random credential is stored in the database. Returning with the same browser and cookies restores the journal. Other browsers start their own journals; clearing cookies loses access. Export in Settings downloads recipes, notes, and photo links; it does not bundle the image files or act as a restore feature.

A valid session from the previous password-based release is migrated automatically to preserve that journal. Keep its existing `JOURNAL_PASSWORD` / `SESSION_SECRET` values during this transition; they are used only to verify legacy cookies, and no login screen is shown. The app does not expose the former shared journal to anonymous visitors.

Without a database, the initial collection remains readable and saves return an explicit error. Photos are persisted in Postgres and accessed through owner-scoped API requests.

## Music

YouTube is the default. Every starting cocktail has an editable suggested soundtrack and a specific video link. Logging a pour or saving a photo starts its visible YouTube player; browsers may require a tap on Play. Playback failure never retries or discards a saved journal entry. Recordings and embedding availability may change.

Apple Music appears in Settings only when configured. To enable it, set `APPLE_MUSIC_DEVELOPER_TOKEN`, or set `APPLE_TEAM_ID`, `APPLE_KEY_ID`, and `APPLE_MUSIC_PRIVATE_KEY` for one-hour signed tokens. Keep signing keys on the server. Playback requires user authorization and an active Apple Music subscription. See [Apple MusicKit](https://developer.apple.com/musickit/). New cocktails can have songs by any artist.

## Initial collection provenance

The 65 initial cocktail names and internal page references were sourced from *Shake It Up: Delicious cocktails inspired by the music of Taylor Swift*, Welbeck, ISBN 9781035419869, using the [publisher listing](https://www.hachette.co.uk/titles/none/shake-it-up/9781035419869/) and the [Ingram Syndetics contents listing at Better World Books](https://www.betterworldbooks.com/product/detail/shake-it-up-delicious-cocktails-inspired-by-the-music-of-taylor-swift-9781035419869). Stable IDs preserve existing journal references. Bibliographic metadata stays internal; it does not impose a workflow on the app.

Ingredients and preparation instructions have been transcribed from user-supplied page photos and recipe text. Dear John Collins uses the provided ingredients and three preparation steps, with consistent ingredient capitalization and unit spacing. The Fiftini vermouth entry preserves the printed ½ oz. / 15 ml amount and flags the conflicting printed teaspoon conversion. Where the source leaves a top-up quantity unspecified, the app says “To top up”; no amount has been invented. The remaining drinks keep their recipe details empty until supplied. Soundtracks are app suggestions inspired by the drink names, using official artist videos or label-provided audio. They are not claimed as verified printed pairings. French 89 uses Blank Space as a suggested 1989-era soundtrack. Every pairing is editable.

## Implementation

- `public/`: browser app and styles.
- `worker/`: shared API, initial catalogue, and soundtrack metadata.
- `server/`: Vercel session adapter and Neon storage adapter.
- `api/index.js` and `vercel.json`: Vercel entry point and routing.
- `drizzle/`: ordered SQL migrations.
- `scripts/`: local helper, builds, and validation.

Mutations require same-origin requests. SQL uses bound parameters. Uploads are limited to 4 MB and validated as JPEG, PNG, or WebP. Every pour/photo uses a stable operation ID for safe retries. Displayed text is escaped. Notes, photos, browser credentials, and signing keys are never committed to this repository.

This personal app is unaffiliated with Taylor Swift or the publisher.
