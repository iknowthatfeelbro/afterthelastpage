# Reader data continuity and account migration
Updated December 25, 2026

- Cloudflare D1 is the canonical home of reader account IDs and shelf data. Authentication credentials and provider IDs must be separate from account data. Never associate a new external identity by matching a username or an unverified email.
- Keep existing account UUIDs and keys valid until a signed-in existing reader explicitly links a verified new login. New auth methods must not automatically overwrite or recreate accounts.
- Keep new migrations additive, backward-compatible, and checked in. Prefer atomic writes for links, unique identity constraints, and versioned sessions. Preserve data export and deletion; don't store plaintext passwords or provider refresh tokens in D1.
- Before any authentication switchover, use D1 Time Travel or a private encrypted export to make a restorable checkpoint. Verify restore procedures against a separate database, not the production database. Backups contain private user information: never commit dumps or credentials to GitHub.
- Verify registration, email verification, login, password reset, account linking, account deletion, logout, guest import, and concurrent shelf sync in a staging environment. Confirm production bindings before activating a new auth method.
- The eventual public domain change must preserve the same database bindings, stable account IDs, and provider authorized-domain configuration. Test both old links and new domain routes; sessions may require a new login after the domain change.
- Free identity services have quotas and can change their terms. Keep a documented provider exit plan and a verified mapping of opaque provider IDs to D1 account IDs. If the new provider cannot import existing password hashes securely, plan a password-reset migration; do not ask people to disclose their passwords.
- No account export or backup of production data was performed as part of this content update.

## Portable accounts (December 25, 2026)
The production key-based login remains unchanged; managed-auth PR #14 is deferred. No external provider, billing or sign-in project is required today.

The additive `reader_identities` table is a provider-neutral boundary. Each verified unique provider/subject pair can point to exactly one existing D1 account, and each account can have one identity per provider. Account IDs are immutable; data, revisions, existing hashes and sessions are unchanged by the schema addition. Deleting an account cascades identity mappings. The table does not grant authentication on its own; no external identity login is implemented on main.

Reader account exports now use `{format: "atlp-reader-backup", version: 1, exportedAt, data}`. This includes only supported private reading preferences/shelf data, not IDs, login/recovery keys, session tokens or account claims. The signed-in restore flow also accepts older raw account exports and bookshelf-only arrays. It validates the entire backup, then atomically merges missing entries using the account's existing revision check. Live entries win conflicts; imported material cannot overwrite existing books, goals or account credentials. Users should retain backups privately; losing both original keys is still unrecoverable unless a backup is imported into a new account.

Before activating a new provider:
1. Record the production D1 database ID and current Time Travel bookmark. Make a private, encrypted recovery checkpoint and perform a restore rehearsal in an **isolated staging database**. Never import SQL into the real production database as a test.
2. Confirm the same account IDs, username, reading data and revision, and identity mappings in staging. Preserve the current COMMUNITY_SALT securely if legacy login remains available. Do not email or commit database dumps or credentials.
3. Use a provider adapter that verifies the identity on the server. Require an authenticated original account and fresh proof of its existing login key, as well as a verified new identity, before attaching them. Never match identities by username or email alone. If the identity is already linked elsewhere, reject the link rather than silently merging accounts.
4. Test sign-in/linking across devices, both login methods, simultaneous shelf edits, deletion, backup restore, and provider outage before enabling via a rollout flag.
5. A later provider move can attach a new verified identity to the same account ID. Password migration may require reset or fresh login; shelves never need to be reconstructed merely because the authentication provider changes.

This is a migration-ready schema and backup/restore workflow, not a completed production backup. A real D1 restore checkpoint has not been verified from this environment.
