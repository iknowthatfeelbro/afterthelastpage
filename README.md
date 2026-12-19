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
