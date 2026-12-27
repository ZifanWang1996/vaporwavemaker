CREATE TABLE waffo_evidence (
  event_id TEXT PRIMARY KEY,
  checkout_id TEXT NOT NULL REFERENCES waffo_checkouts(id),
  payment_id TEXT UNIQUE,
  paid_at INTEGER,
  period_start INTEGER,
  period_end INTEGER,
  CHECK ((payment_id IS NOT NULL AND paid_at IS NOT NULL AND period_start IS NULL AND period_end IS NULL)
    OR (payment_id IS NULL AND paid_at IS NULL AND period_start IS NOT NULL AND period_end IS NOT NULL AND period_end > period_start))
);
CREATE INDEX waffo_evidence_checkout ON waffo_evidence(checkout_id);
