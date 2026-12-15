-- One-time pilot cutover AFTER the new dual writer is active. The registry
-- launched today. Guard against applying after midnight or to a different week.
-- Each daily/monthly cell takes the greater of its own count and the weekly
-- counter in this same SQLite statement. Re-running today is idempotent.
WITH previous AS (
  SELECT week,archive,'unstream' AS node,side,position,listens AS amount FROM weekly_plays
  UNION ALL
  SELECT week,archive,node,'',0,downloads FROM weekly_downloads
), slots(grain,bucket) AS (
  VALUES ('day',date('now')),('month',strftime('%Y-%m','now'))
)
INSERT INTO live_counts(grain,bucket,archive,node,side,position,amount)
SELECT grain,bucket,p.archive,p.node,p.side,p.position,p.amount
FROM previous p JOIN replicas r USING (node,archive) CROSS JOIN slots
WHERE date(r.analytics_from/1000,'unixepoch')=date('now')
  AND p.week=date('now','-6 days','weekday 1') AND p.amount>0
ON CONFLICT(grain,bucket,archive,node,side,position) DO UPDATE SET amount=max(amount,excluded.amount);
