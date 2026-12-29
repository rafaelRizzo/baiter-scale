-- "Segunda a sexta" vira um horário por dia, mantendo o que estava salvo
INSERT OR IGNORE INTO `business_hours` (`day`, `starts_at`, `ends_at`)
SELECT d.`day`, h.`starts_at`, h.`ends_at`
FROM `business_hours` h
JOIN (SELECT 'monday' AS `day` UNION ALL SELECT 'tuesday' UNION ALL SELECT 'wednesday' UNION ALL SELECT 'thursday' UNION ALL SELECT 'friday') d
WHERE h.`day` = 'weekday';
--> statement-breakpoint
DELETE FROM `business_hours` WHERE `day` = 'weekday';
