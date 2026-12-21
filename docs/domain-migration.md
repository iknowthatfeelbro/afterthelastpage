# Custom domain launch checklist

No domain has been purchased, selected or configured. The existing Pages site remains
the production site. No paid services are needed for these preparations.

## Before redirecting traffic

- [ ] Choose and register a domain only after the owner confirms its availability,
  registration price and renewal price. Add it to the existing Cloudflare Pages
  project (not a new project or a new D1 database). Confirm HTTPS on the new host.
- [ ] Run `python3 tools/domain_preflight.py` on current main. Review the old-host
  inventory. This tool is read-only; it does not change DNS, files or database records.
- [ ] Inventory browser-only guest data. Cookies and localStorage are scoped to
  the old origin; they do **not** carry over to a new domain. On the old site,
  encourage readers to create/sign into an account, save both credentials privately,
  import device reading data, and confirm it has synced. Readers who have accounts
  must sign in again; the same production D1 binding and secrets must remain intact.
  Guest-only reading data, theme preferences and other local-only state need a
  migration/export plan or clear advance notice. Do not silently redirect guests
  before giving them a chance to protect their data. Never copy session cookies.
- [ ] Update the canonical host in both build generators and generated site files;
  review social-card URLs, share links and quiz image captions, static and dynamic
  RSS, both sitemaps, robots.txt, managed article metadata, calendar event URLs,
  and tests. Preserve the original calendar event UID and stable RSS item GUID
  values so saved events/feed readers are not unnecessarily duplicated. Do not
  blindly replace every occurrence of the old hostname.
- [ ] Verify GTM/Analytics stays installed exactly once on public pages and that
  no account keys, private reading data or admin credentials are captured. Update
  the web stream and search-engine properties as appropriate; retain historical
  analytics. Verify the new sitemap and IndexNow ownership before submitting URLs.
- [ ] From the new branch, run `python3 tools/build_content.py`,
  `python3 tools/check_site.py`, `node --test tools/*.test.mjs` and
  `python3 tools/domain_preflight.py --host YOUR_NEW_DOMAIN`. Review any residual
  legacy references individually. Check actual live metadata and RSS after deployment.
- [ ] Test mobile navigation, quiz results/cards, share links, covers, calendar
  downloads, login, sync, moderation and editorial actions against the new host.
  Test only with disposable data and no real credentials in logs. Same-origin APIs
  should use the same existing production D1 binding; confirm this before cutover.

## Cutover

- [ ] When old-origin readers are ready, use Cloudflare's Pages-to-custom-domain
  redirect procedure: permanent redirect (301), preserve path suffix and query
  string. Check existing Pinterest URLs, deep book links and quiz result URLs.
  Avoid redirect loops and ensure the new canonical pages do not redirect back.
- [ ] Update social-profile links, official contact material and referral directory
  listings as appropriate. Resume newly planned promotional outreach only after
  the owner approves.
- [ ] Monitor Search Console, analytics, 404s and account sync. Retain the old
  Pages project and existing database; if the migration fails, disable the redirect
  until the issue is fixed. Do not delete the old project or rotate secrets as
  part of a hostname change.
- [ ] Consider a brand email separately; it is not required for a custom domain
  and does not have to replace the existing business mailbox.

Useful official guidance:
- https://developers.cloudflare.com/pages/configuration/custom-domains/
- https://developers.cloudflare.com/pages/how-to/redirect-to-custom-domain/
