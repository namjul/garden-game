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
    received_at,
    sum(is_session_start) OVER (
      PARTITION BY visitor_id, run_id
      ORDER BY received_at
    ) AS session_ord
  FROM marked
),
sessions AS (
  SELECT
    visitor_id,
    run_id,
    session_ord,
    min(received_at) AS started_at,
    max(received_at) AS last_updated_at,
    max(received_at) - min(received_at) AS length_ms,
    count(*) AS signal_count
  FROM numbered
  GROUP BY visitor_id, run_id, session_ord
)
SELECT
  count(*) AS session_count,
  round(avg(length_ms) / 60000.0, 2) AS avg_length_minutes,
  round(min(length_ms) / 60000.0, 2) AS min_length_minutes,
  round(max(length_ms) / 60000.0, 2) AS max_length_minutes,
  round(avg(signal_count), 2) AS avg_signals_per_session
FROM sessions;
