// Additive migration only. Existing community and editorial tables are untouched.
export const readerSchema=[
 'CREATE TABLE IF NOT EXISTS reader_accounts (id TEXT PRIMARY KEY, username TEXT NOT NULL UNIQUE, login_hash TEXT NOT NULL, recovery_hash TEXT NOT NULL, auth_version INTEGER NOT NULL DEFAULT 1, data TEXT NOT NULL DEFAULT \'{}\', revision INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL)',
 'CREATE TABLE IF NOT EXISTS reader_sessions (token_hash TEXT PRIMARY KEY, account_id TEXT NOT NULL REFERENCES reader_accounts(id) ON DELETE CASCADE, auth_version INTEGER NOT NULL, expires INTEGER NOT NULL)',
 'CREATE INDEX IF NOT EXISTS reader_account_created ON reader_accounts(created)',
 'CREATE INDEX IF NOT EXISTS reader_session_account ON reader_sessions(account_id)',
 'CREATE INDEX IF NOT EXISTS reader_session_expiry ON reader_sessions(expires)',
 'CREATE TABLE IF NOT EXISTS reader_limits (key TEXT PRIMARY KEY, expires INTEGER NOT NULL, used INTEGER NOT NULL)',
 'CREATE INDEX IF NOT EXISTS reader_limit_expiry ON reader_limits(expires)',
 'CREATE TABLE IF NOT EXISTS reader_identities (provider TEXT NOT NULL, subject TEXT NOT NULL, account_id TEXT NOT NULL REFERENCES reader_accounts(id) ON DELETE CASCADE, linked INTEGER NOT NULL, PRIMARY KEY(provider,subject), UNIQUE(account_id,provider))',
 'CREATE TABLE IF NOT EXISTS reader_identity_deletions (provider TEXT NOT NULL, subject_hash TEXT NOT NULL, requested INTEGER NOT NULL, PRIMARY KEY(provider,subject_hash))'
];
export async function ensureReaderSchema(db){
 try{await db.prepare('SELECT a.id FROM reader_accounts a LEFT JOIN reader_identities i ON i.account_id=a.id LEFT JOIN reader_identity_deletions d ON 1=0 LIMIT 1').first();}
 catch{await db.batch(readerSchema.map(sql=>db.prepare(sql)));}
}

