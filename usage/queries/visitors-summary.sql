WITH ordered AS (
  SELECT
    visitor_id,
    run_id,
    received_at,
    lag(received_at) OVER (
      PARTITION BY visitor_id, run_id
      ORDER BY received_at
    ) AS prev_at
  FROM signals
),
marked AS (
  SELECT
    visitor_id,
    run_id,
    received_at,
    CASE
      WHEN prev_at IS NULL THEN 1
      WHEN received_at - prev_at >= :gap_ms THEN 1
      ELSE 0
    END AS is_session_start
  FROM ordered
),
numbered AS (
  SELECT
    visitor_id,
    run_id,
    sum(is_session_start) OVER (
      PARTITION BY visitor_id, run_id
      ORDER BY received_at
    ) AS session_ord
  FROM marked
),
sessions AS (
  SELECT visitor_id, run_id, session_ord
  FROM numbered
  GROUP BY visitor_id, run_id, session_ord
),
per_visitor AS (
  SELECT
    visitor_id,
    count(*) AS session_count,
    CASE WHEN count(*) > 1 THEN 1 ELSE 0 END AS returned,
    count(*) - 1 AS return_sessions
  FROM sessions
  GROUP BY visitor_id
)
SELECT
  count(*) AS visitor_count,
  coalesce(sum(returned), 0) AS returning_visitors,
  coalesce(sum(return_sessions), 0) AS total_return_sessions
FROM per_visitor;
