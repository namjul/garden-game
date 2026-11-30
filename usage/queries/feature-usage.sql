WITH latest_per_run AS (
  SELECT s.*
  FROM signals s
  JOIN (
    SELECT run_id, max(id) AS max_id
    FROM signals
    WHERE json_extract(stats, '$.v') = 1
    GROUP BY run_id
  ) last_row ON s.id = last_row.max_id
)
SELECT
  count(*) AS tracked_runs,
  sum(CASE WHEN json_extract(stats, '$.language') = 'ENG' THEN 1 ELSE 0 END) AS lang_eng,
  sum(CASE WHEN json_extract(stats, '$.language') = 'GER' THEN 1 ELSE 0 END) AS lang_ger,
  sum(CASE WHEN json_extract(stats, '$.retrievalMode') = 'both' THEN 1 ELSE 0 END) AS mode_both,
  sum(CASE WHEN json_extract(stats, '$.retrievalMode') = 'allocentric' THEN 1 ELSE 0 END) AS mode_allo_only,
  sum(CASE WHEN json_extract(stats, '$.retrievalMode') = 'egocentric' THEN 1 ELSE 0 END) AS mode_ego_only,
  sum(CASE WHEN json_extract(stats, '$.skippedTraining') = 1 THEN 1 ELSE 0 END) AS skipped_training,
  sum(CASE WHEN json_extract(stats, '$.adaptiveScoring') = 0 THEN 1 ELSE 0 END) AS raw_scoring_runs,
  sum(CASE WHEN json_extract(stats, '$.enforceStartLock') = 0 THEN 1 ELSE 0 END) AS unlocked_start_runs,
  sum(CASE WHEN json_extract(stats, '$.fromSharedSeed') = 1 THEN 1 ELSE 0 END) AS shared_seed_runs,
  sum(CASE WHEN json_extract(stats, '$.counts.guideOpens') > 0 THEN 1 ELSE 0 END) AS runs_with_guide,
  sum(CASE WHEN json_extract(stats, '$.counts.shareCopies') > 0 THEN 1 ELSE 0 END) AS runs_with_share_copy
FROM latest_per_run;
