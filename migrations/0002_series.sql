CREATE TABLE users(id TEXT PRIMARY KEY,google_sub TEXT NOT NULL UNIQUE);
CREATE TABLE sessions(token_hash TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,expires_at INTEGER NOT NULL);
CREATE INDEX sessions_user ON sessions(user_id);
CREATE TABLE oauth_states(state_hash TEXT PRIMARY KEY,browser_hash TEXT NOT NULL,nonce TEXT NOT NULL,verifier TEXT NOT NULL,term TEXT NOT NULL,expires_at INTEGER NOT NULL);
CREATE TABLE entitlements(user_id TEXT PRIMARY KEY REFERENCES users(id),tier TEXT NOT NULL CHECK(tier IN ('series','series-year')),paid_until INTEGER NOT NULL,cancel_at_period_end INTEGER NOT NULL DEFAULT 0);
CREATE TABLE series_layouts(user_id TEXT NOT NULL REFERENCES users(id),id TEXT NOT NULL,name TEXT NOT NULL,settings_json TEXT NOT NULL CHECK(json_valid(settings_json)),PRIMARY KEY(user_id,id));
CREATE TABLE series_exports(user_id TEXT NOT NULL REFERENCES users(id),id TEXT NOT NULL,month TEXT NOT NULL,count INTEGER NOT NULL CHECK(count BETWEEN 1 AND 5),state TEXT NOT NULL CHECK(state IN ('reserved','released','committed')),expires_at INTEGER NOT NULL,PRIMARY KEY(user_id,id));
CREATE INDEX exports_usage ON series_exports(user_id,month,state,expires_at);
