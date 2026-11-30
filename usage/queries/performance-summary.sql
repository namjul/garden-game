WITH latest_per_run AS (
  SELECT s.*
  FROM signals s
  JOIN (
    SELECT run_id, max(id) AS max_id
    FROM signals
    WHERE run_id != 'menu' AND json_extract(stats, '$.v') = 1
    GROUP BY run_id
  ) last_row ON s.id = last_row.max_id
)
SELECT
  CASE WHEN json_extract(stats, '$.adaptiveScoring') = 1 THEN 'adaptive' ELSE 'raw' END AS scoring_mode,
  CASE WHEN json_extract(stats, '$.completed') = 1 THEN 'completed' ELSE 'partial' END AS run_status,
  count(*) AS run_count,
  sum(json_extract(stats, '$.counts.alloRecalls')) AS total_allo_recalls,
  round(
    1.0 * sum(json_extract(stats, '$.counts.alloPointsSum'))
      / nullif(sum(json_extract(stats, '$.counts.alloRecalls')), 0),
    2
  ) AS avg_allo_points,
  sum(json_extract(stats, '$.counts.egoRecalls')) AS total_ego_recalls,
  round(
    1.0 * sum(json_extract(stats, '$.counts.egoPointsSum'))
      / nullif(sum(json_extract(stats, '$.counts.egoRecalls')), 0),
    2
  ) AS avg_ego_points
FROM latest_per_run
GROUP BY scoring_mode, run_status
ORDER BY scoring_mode, run_status;
