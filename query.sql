SELECT id, user_id, name, is_suspended, suspended_until, suspension_reason FROM users WHERE is_suspended = 1 LIMIT 10;
