-- Add structured report fields and moderation columns

ALTER TABLE `reports`
  ADD COLUMN `category` ENUM('INAPPROPRIATE_LANGUAGE','HARASSMENT','SPAM','PLAGIARISM','OTHER') NULL AFTER `item_id`,
  ADD COLUMN `details` LONGTEXT NULL AFTER `category`,
  ADD COLUMN `severity` ENUM('LOW','MEDIUM','HIGH') NOT NULL DEFAULT 'MEDIUM' AFTER `details`,
  ADD COLUMN `anonymous` TINYINT(1) NOT NULL DEFAULT 0 AFTER `severity`,
  ADD COLUMN `evidence_url` VARCHAR(500) NULL AFTER `anonymous`;

ALTER TABLE `users`
  ADD COLUMN `is_suspended` TINYINT(1) NOT NULL DEFAULT 0 AFTER `last_login_at`,
  ADD COLUMN `suspended_until` DATETIME NULL AFTER `is_suspended`,
  ADD COLUMN `is_banned` TINYINT(1) NOT NULL DEFAULT 0 AFTER `suspended_until`;

-- Backfill structured fields from existing JSON stored in `reason` (if present)
-- This assumes MySQL 5.7+/8.x with JSON functions available.
UPDATE `reports`
SET
  `category` = JSON_UNQUOTE(JSON_EXTRACT(`reason`, '$.category')),
  `details` = JSON_UNQUOTE(JSON_EXTRACT(`reason`, '$.details')),
  `severity` = JSON_UNQUOTE(JSON_EXTRACT(`reason`, '$.severity')),
  `anonymous` = CASE WHEN JSON_EXTRACT(`reason`, '$.anonymous') = true THEN 1 WHEN JSON_EXTRACT(`reason`, '$.anonymous') = false THEN 0 ELSE `anonymous` END,
  `evidence_url` = JSON_UNQUOTE(JSON_EXTRACT(`reason`, '$.evidence_url'))
WHERE JSON_VALID(`reason`);
