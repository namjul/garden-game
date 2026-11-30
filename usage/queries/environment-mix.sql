SELECT
  coalesce(country, 'unknown') AS country,
  coalesce(device_type, 'unknown') AS device_type,
  coalesce(os, 'unknown') AS os,
  coalesce(browser, 'unknown') AS browser,
  count(*) AS signal_count,
  count(DISTINCT visitor_id) AS visitor_count
FROM signals
GROUP BY country, device_type, os, browser
ORDER BY signal_count DESC;
