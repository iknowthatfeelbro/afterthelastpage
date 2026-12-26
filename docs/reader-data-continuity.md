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
