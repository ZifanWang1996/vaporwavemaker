CREATE TABLE waffo_checkouts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  tier TEXT NOT NULL CHECK(tier IN ('series','series-year')),
  product_id TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  subscription_id TEXT UNIQUE
);
CREATE INDEX waffo_checkouts_user ON waffo_checkouts(user_id);
CREATE TABLE waffo_payments (
  payment_id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL UNIQUE,
  checkout_id TEXT NOT NULL REFERENCES waffo_checkouts(id),
  paid_until INTEGER NOT NULL
);
