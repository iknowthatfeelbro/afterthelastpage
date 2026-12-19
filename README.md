# After the Last Page
Independent book discovery, quizzes, editorial, and reader community.

## Update the content
The source of truth for the Spice Shelf, Release Radar and Midnight Edition is
`content/books.json`, `content/releases.json` and `content/articles.json`.
Use official authors, publishers, or reliable reporting to verify each listing.
Use `precision: "month"` for month-only dates and reserve the undated watchlist
for projects without a verified date. Never fabricate reader reviews or vote counts.
Run `python3 tools/build_content.py` from the repository root after updating the files,
and commit both the JSON and generated site files. The folder to deploy is
`after-the-last-page/`. The reading room keeps its data only in the user's browser.

## Publish the frontend
The existing Cloudflare Pages project can serve the generated static site straight
away. If using Git integration, set the root directory to `after-the-last-page`,
framework preset None, no build command (the files are pre-generated), and output
directory `.`. If using Direct Upload, the dashboard drag-and-drop uploader serves
static content but does not deploy Pages Functions. Use Wrangler to deploy the
folder **with its functions directory** instead:
```sh
cd after-the-last-page
npx wrangler pages deploy . --project-name after-the-last-page
```
Confirm the project name in the Cloudflare dashboard before deployment.

## Enable genuine community reviews, comments and polls
The public pages work before the backend is configured; reviews and polls will
show that submissions are not open rather than show made-up activity.

1. In the Cloudflare account, create a D1 database named `atlp-community`.
2. Run the schema at `cloudflare/community-schema.sql` using the D1 console or
   authenticated Wrangler from the repo root:
   ```sh
   npx wrangler d1 execute atlp-community --remote --file=cloudflare/community-schema.sql
   ```
3. In the Pages project's settings, add a D1 binding named **DB** pointing to the
   new database. Configure the appropriate production environment; use a separate
   database for preview if testing.
4. Add two encrypted environment secrets: **COMMUNITY_SALT** and **MODERATION_KEY**.
   Each must be at least 24 characters, generated independently with strong random
   values. Never commit or share the secrets. Rotating the salt resets the ability
   to recognize prior votes. Keep the moderation key in a password manager.
5. Deploy using Wrangler or a Git-connected Pages build. Visit a book page and make
   a test submission. At `/moderate.html`, enter the moderation key and approve
   or reject submissions. Refresh the book page to confirm that only an approved
   review is publicly visible, then remove the test entry if necessary. The moderator
   queue also accepts reports of approved posts.
   
Be aware: no accounts, private messaging, identity verification or cloud-synced
reading lists are implemented in this version. Votes use keyed network fingerprints,
so shared networks may count as one voter; these are not verified unique-person
counts. Submission filtering and rate limits are not a substitute for active
moderation. Review Cloudflare free-tier quotas and service terms before launch.
The moderation URL is intentionally not linked in public navigation; its API checks
the secret. Do not publish the secret. Community privacy and corrections policy:
`/community-policy.html`.

Cloudflare documentation:
- https://developers.cloudflare.com/pages/get-started/direct-upload/
- https://developers.cloudflare.com/pages/functions/bindings/#d1-databases
- https://developers.cloudflare.com/pages/functions/bindings/#secrets
- https://developers.cloudflare.com/d1/get-started/

## Check the build
`python3 tools/build_content.py` rebuilds static content.
Run `python3 tools/check_site.py` to verify all generated HTML links, anchors and catalog routes.
`node --test tools/community.test.mjs` exercises the real endpoint handlers against
a temporary SQLite database (Node 22.13+). It does not deploy to Cloudflare.

## Magazine update: editorial studio
After deploying, open **/editor-studio.html** and unlock with your existing
moderation key. The first authenticated request creates the new editor table and
index automatically in the existing D1 database, without modifying the existing
community tables or requiring a new binding. If automatic initialization fails,
run the idempotent `cloudflare/editorial-schema.sql` in the D1 console.
No password is stored by the studio: it stays in tab memory until locked/reloaded.
Rotate the moderation key privately before public promotion if it has been shared.

Create **books, editorial stories, or upcoming releases** with optional uploaded
artwork, a source URL, and an optional future publish time. Entries appear in
global search and their appropriate catalog/listing; author's pages incorporate
new entries. Public pages for saved editor content use `/read/editor-…` with
server-rendered headline, body and social metadata. The publication sitemap lists
only visible entries; unpublished or archived content and images return 404.
Images are client-resized and stored in D1 (330 KB maximum file size, up to
500 studio entries in this initial version). Use only images you have permission
to publish. Do not upload videos to D1; an optional public YouTube link is supported
for stories, with a click-to-load privacy-enhanced player.
The original checked-in 28 books, 22 releases and 6 articles remain managed by
`content/*.json`; studio entries can be edited and archived independently.
This is a shared operator key, not separate editor accounts. Following authors
and series is local to each reader's browser; it does not send alerts.

Moderation now has pending/reported, published, rejected history, and all views
with search and pagination. Remove posts directly from the published view;
permanently delete rejected posts from history after confirming.

### Test
Run `node --test tools/community.test.mjs tools/editor.test.mjs` for SQLite-backed
endpoint tests and `python3 tools/check_site.py` to validate generated routes.
For live responsive browser checks, install Playwright and its Chromium browser,
then run `node tools/mobile-check.mjs https://after-the-last-page.pages.dev` from
the repository root after deployment. This does not submit content or cast votes.
The test checks horizontal overflow, navigation, and persisted themes at
320/360/390/430/768/1280px widths. Physical phone testing is still recommended.

### Original visual assets
`assets/reading-table.webp` and `assets/stormside-editorial.webp` are original
AI-assisted editorial photos (not official cover artwork). Prompt direction:
natural reading-table photography with an open cream book, burgundy bookmark and
iced coffee; stormy coastal window with an unmarked burgundy notebook, rain, paper
and pencil. Built-in image generation was used, then optimized as WebP.
The original page-turn logo and social card were composed as raster assets.
`assets/stormside-short.mp4` is an original 15-second vertical motion graphic with
original instrumental bed and captions; no borrowed music or voiceover.

## BookTok companion update
- The homepage now prioritizes concise news, near-term release listings, the playable featured quiz, book events, and a six-at-a-time book shelf. The catalog, filters, quiz results, reading-room saves and recommendations remain available.
- `/events.html` includes sourced starter events, city/type filters and all-day calendar downloads. A calendar download does not guarantee admission; confirm local times, venue and tickets with the organizer. Starter source data is in `content/events.json`.
- `/videos.html` includes three original captioned shorts and a randomized queue that accepts reviewed public TikToks. A TikTok-only filter is intentionally empty until an editor approves posts. Videos are not downloaded or rehosted; the official TikTok player is loaded on a reader's explicit click. Removed or blocked posts can be skipped.
- From **Editorial Studio**, choose **Manage BookTok videos & events** (`/curation.html`). Unlock with the same existing moderation key, paste a full public TikTok URL (`https://www.tiktok.com/@creator/video/...`) or an official event link, review the original, confirm suitability and publish. Archive an item to remove it. This dashboard uses a separate D1 table automatically created on the first authenticated request; no new binding or password is necessary. Do not add third-party material that you have not reviewed or that cannot be embedded.
- Selected author backlists are maintained in `content/bibliographies.json`. These are not exhaustive, and titles without a full book page are not presented as reviewed. Follows are browser-local; My Room and the homepage show matching releases and coverage instead of promising alerts.
- Build: `python tools/build_content.py`; check: `python tools/check_site.py` and `node --test tools/community.test.mjs tools/editor.test.mjs tools/curation.test.mjs tools/companion.test.mjs`. For viewport checks run `CHROMIUM_PATH=/path/to/chromium node tools/mobile-check.mjs <preview-url>`.

## Social discovery design
The home layout lives in `tools/social_home.py`; the regular build regenerates it
using the existing content JSON. The editorial rail's selection is the `PICKS`
tuple, not a measured ranking or a claim of reader activity. Adjust it to feature
other existing catalog IDs as coverage changes.

The shared palette, navigation, type and two-column discovery layout are in the
last section of `after-the-last-page/edition.css`. The new photo-style asset
`after-the-last-page/assets/reading-nook.webp` was generated with the built-in
image generator as a warm, naturally lit reading nook with an annotated paperback,
stacked burgundy and rose hardbacks, soft linen, and iced coffee. It is an editorial
photo-style illustration, not a photo of a real location or community members.

Book jackets are loaded lazily using the ISBN-to-edition mapping in
`after-the-last-page/brand.js` and the
[Open Library Covers API](https://openlibrary.org/dev/docs/api/covers).
ISBNs come from the corresponding publisher listings in `content/books.json`
where provided, or the linked publisher/distributor catalogues for alternate
editions (e.g. Fourth Wing paperback 9781649377371, ACOTAR 9781635575569,
The Love Hypothesis 9780593336823, Lights Out 9781638932239, Heated Rivalry
9781335534637). Open Library hosts the thumbnails; do not bulk download them.
The image-only CSP permits Internet Archive hosts as well, because the Covers API
redirects some JPEG requests to archive.org storage servers. Harlequin-hosted
cover thumbnails for the six homepage selections and The Long Game are linked from publisher or distributor catalogues; the browser falls back to Open Library after a failure, an invalid image, or a five-second timeout. Shelf images start loading only near the viewport. The title card remains visible if both sources fail.
Additional verified ISBNs map Iron Flame, Onyx Storm, and Rites of the Starling.
Covers may differ by edition or be unavailable, and the layout retains a clearly
labeled text tile instead of a broken image. No new account or paid API key is
needed. The policy explains the external image requests. Do not use book jackets
as merchandise artwork; use original or properly licensed designs.

The editor studio, moderation, D1 community database, video curation, author
follows and reading-room storage are unchanged. The global nav still includes
all destinations, with the author directory, series guides, edition watches,
and coming-soon shop under More.

## Daily homepage and book discovery
The homepage now has a compact hero, six book picks, trope links, news, one playable quiz, three upcoming releases and short event/video/club previews. The dedicated `/books.html` page contains the catalog, filters, save controls, TBR Roulette, similar-book finder, and follow/trending updates. Legacy homepage shelf and recommendation anchors redirect to the new route. Homepage quiz code is independent from the book tools.

The public root IndexNow key file verifies the site for free search engine URL notifications. It is not a login secret. Submit the canonical homepage and changed public URLs only after production deploy; acceptance does not guarantee indexing or ranking.

## Public contact, sharing and syndication

The public contact page is /contact and uses our dedicated contact mailbox.
Email links use the visitor's default email client; no contact form database is needed.
Public page share controls use the native share sheet when supported and copy a
clean URL otherwise. Book filters can be shared; admin and personal room data
are never included. Existing quiz result links remain available.

The editorial RSS feed is /feed.xml. The Pages Function includes only currently
published articles, combines these with the six (or more) curated JSON articles,
and keeps drafts, future items, archived posts and reader data out of the feed.
The content builder also regenerates a static XML fallback for static hosts.
For feed directories, submit https://after-the-last-page.pages.dev/feed.xml.

## Mobile reader tools (December 19, 2026)
- `/daily.html` rotates a daily question and catalog selection on the Eastern calendar. Daily votes close at the end of that date; weekly matchups close Sunday night. Archive links remain readable for 90 days, with real recorded totals only.
- `/match.html` uses browser-local pass/save signals and genre/trope affinity. Buttons and arrow keys provide the same actions as horizontal gestures; saves go to My Room.
- My Room now has a local nickname, favorites, DNF status, completion dates, month-specific goals and opt-in vertical reading-summary cards. Previously completed books have no inferred completion date. No cross-device accounts.
- Community replies use `reply:<approved parent UUID>` in the existing posts table; helpful votes use `helpful:<post UUID>` in the existing votes table. No additional D1 migration or binding is required. Replies are one level deep, approved by the existing moderation queue, and inaccessible if their parent is removed. Author/series/feedback discussions use existing moderation too.
- Exact-day release listings offer an all-day .ics calendar item with an optional calendar-app reminder; month-only dates do not get fabricated days. Date changes require re-adding the calendar item.
- `/whats-new.html` provides the changelog, installation guidance, and moderated suggestions. The manifest and service worker support installing the mobile web app; the worker never caches reader records, API responses, admin dashboards, or online page HTML, and supplies only a simple offline fallback.
- `retail-config.js` is intentionally disabled for affiliate sales. Ordinary Amazon search links do not earn commissions. Following successful Associates registration, put actual generated product links (including the assigned tag) in the ID-keyed map, set enabled true, and verify program-compliant link and website disclosures. No unofficial price feeds, product reviews, or guessed affiliate tags.
- New features preserve Google Tag Manager and all existing community/editor bindings. Test with `node --test tools/*.test.mjs` and `python tools/check_site.py`.

## Reader accounts (December 19, 2026)

- Open `/account.html`. Accounts are optional; guests continue using their existing local storage.
- The site generates two independent 192-bit random keys (login and recovery). Save both someplace secure. We intentionally do not support user-chosen weak passwords or email reset at this stage. Recovery rotates both keys and revokes every older session.
- Uses the existing production `DB` D1 binding and `COMMUNITY_SALT` secret (purpose-separated HMAC for credentials and sessions). Do not rotate that salt casually: rotating it invalidates existing reader credentials and sessions. The existing moderator credential remains separate. Login/session hashes only are stored. The first signup or protected account-statistics request creates the additive reader tables using `reader-schema.js`; no existing community/editorial table is modified.
- Account data is private and only accessible using an authenticated, secure HttpOnly cookie. JSON writes check request origin and account ID. Sessions expire after 30 days. Account pages omit GTM; regular public pages retain site analytics.
- Books, status, favorites, custom books, saved releases, follows, challenge prompts, nicknames, monthly goals and Book Match preferences sync across devices. Theme, public comments, poll choices, quiz outcomes and calendar downloads are not account data. Guest import is explicit, only adds missing records and leaves the original guest data intact. Independent item changes merge on the server; simultaneous edits to the same item are last-write-wins. Account data lives in memory during a visit and is not cached in browser persistent storage. Wait for "Saved to your account" before leaving; unsynced changes can be exported.
- The account dashboard supports export, recovery, logout and self-service deletion. Public contributions are not linked to accounts and are not deleted with private data. Moderators use the existing moderation key and the "Reader accounts" view for aggregate account counts and signup trends, not private reading data, usernames or keys. Counts exclude deleted accounts; active sessions do not imply a reader is currently online.
- Production preview may intentionally lack D1 and secrets. All account endpoints safely fail closed if the binding or secret is unavailable. Tests use a real in-memory SQLite database to exercise first-run schema creation, account isolation, concurrent updates, recovery, deletion and moderator statistics.
