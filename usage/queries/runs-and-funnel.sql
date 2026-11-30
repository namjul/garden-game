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
  count(*) AS total_runs,
  count(DISTINCT visitor_id) AS players_with_runs,
  round(1.0 * count(*) / nullif(count(DISTINCT visitor_id), 0), 2) AS avg_runs_per_player,
  sum(CASE WHEN json_extract(stats, '$.counts.trialsCompleted') = 0
            AND (json_extract(stats, '$.counts.alloRecalls') + json_extract(stats, '$.counts.egoRecalls')) = 0
           THEN 1 ELSE 0 END) AS dropped_before_first_recall,
  sum(CASE WHEN json_extract(stats, '$.counts.trialsCompleted') >= 1 THEN 1 ELSE 0 END) AS reached_round_1,
  sum(CASE WHEN json_extract(stats, '$.counts.trialsCompleted') >= 4 THEN 1 ELSE 0 END) AS reached_round_4,
  sum(CASE WHEN json_extract(stats, '$.counts.trialsCompleted') >= 12 THEN 1 ELSE 0 END) AS reached_round_12,
  sum(CASE WHEN json_extract(stats, '$.completed') = 1 THEN 1 ELSE 0 END) AS completed_runs,
  round(avg(json_extract(stats, '$.counts.trialsCompleted')), 2) AS avg_trials_completed
FROM latest_per_run;
