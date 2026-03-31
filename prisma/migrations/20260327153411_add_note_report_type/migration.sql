-- CreateTable
CREATE TABLE `activity_log` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `action_type` ENUM('VIEW_NOTE', 'WATCH_VIDEO', 'ASK_DOUBT', 'ANSWER_DOUBT', 'TAKE_QUIZ', 'POMODORO') NOT NULL,
    `item_id` INTEGER NULL,
    `duration_seconds` INTEGER NULL DEFAULT 0,
    `created_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `user_id`(`user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `admin_audit_log` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `admin_id` INTEGER NOT NULL,
    `action` VARCHAR(255) NOT NULL,
    `details` TEXT NULL,
    `created_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `admin_id`(`admin_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `annotations` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `note_id` INTEGER NOT NULL,
    `highlight_text` TEXT NOT NULL,
    `comment` TEXT NULL,
    `color` VARCHAR(20) NULL DEFAULT '#fbbf24',
    `start_offset` INTEGER NULL DEFAULT 0,
    `end_offset` INTEGER NULL DEFAULT 0,
    `is_public` BOOLEAN NULL DEFAULT true,
    `created_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `idx_annotations_note`(`note_id`),
    INDEX `user_id`(`user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `bookmarks` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `item_type` ENUM('NOTE', 'VIDEO', 'DOUBT', 'IDEA', 'TRAIL') NOT NULL,
    `item_id` INTEGER NOT NULL,
    `collection_id` INTEGER NULL,
    `created_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `collection_id`(`collection_id`),
    UNIQUE INDEX `unique_bookmark`(`user_id`, `item_type`, `item_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `collections` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `description` TEXT NULL,
    `color` VARCHAR(20) NULL DEFAULT '#6366f1',
    `created_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `user_id`(`user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `comment_votes` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `comment_id` INTEGER NOT NULL,
    `vote_type` ENUM('UP', 'DOWN') NOT NULL,
    `created_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `comment_id`(`comment_id`),
    UNIQUE INDEX `unique_comment_vote`(`user_id`, `comment_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `comments` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `item_type` ENUM('NOTE', 'IDEA', 'PAPER', 'EVENT', 'DOUBT', 'VIDEO', 'POLL') NOT NULL,
    `item_id` INTEGER NOT NULL,
    `parent_id` INTEGER NULL,
    `content` TEXT NOT NULL,
    `upvotes` INTEGER NULL DEFAULT 0,
    `created_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `idx_comments_item`(`item_type`, `item_id`),
    INDEX `parent_id`(`parent_id`),
    INDEX `user_id`(`user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `rate_limit_windows` (
    `key_hash` VARCHAR(64) NOT NULL,
    `limiter_key` VARCHAR(191) NOT NULL,
    `count` INTEGER NOT NULL DEFAULT 1,
    `window_started_at` TIMESTAMP(0) NOT NULL,
    `expires_at` TIMESTAMP(0) NOT NULL,
    `created_at` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `updated_at` TIMESTAMP(0) NOT NULL,

    INDEX `idx_rate_limit_expires`(`expires_at`),
    INDEX `idx_rate_limit_key`(`limiter_key`),
    PRIMARY KEY (`key_hash`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `content_cross_refs` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `item_type` ENUM('NOTE', 'VIDEO', 'DOUBT') NOT NULL,
    `item_id` INTEGER NOT NULL,
    `related_subject_id` INTEGER NOT NULL,
    `created_by` INTEGER NOT NULL,
    `created_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `created_by`(`created_by`),
    INDEX `related_subject_id`(`related_subject_id`),
    UNIQUE INDEX `unique_ref`(`item_type`, `item_id`, `related_subject_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `doubt_answers` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `doubt_id` INTEGER NOT NULL,
    `answer` TEXT NOT NULL,
    `is_ai_generated` BOOLEAN NULL DEFAULT false,
    `is_verified` BOOLEAN NULL DEFAULT false,
    `context_chunks` JSON NULL,
    `answered_by` INTEGER NULL,
    `upvotes` INTEGER NULL DEFAULT 0,
    `created_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),
    `teacher_status` ENUM('NONE', 'CORRECT', 'INCORRECT') NULL DEFAULT 'NONE',

    INDEX `answered_by`(`answered_by`),
    INDEX `doubt_id`(`doubt_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `doubt_links` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `source_doubt_id` INTEGER NOT NULL,
    `target_doubt_id` INTEGER NOT NULL,
    `link_type` ENUM('PREREQUISITE', 'RELATED', 'BUILDS_ON') NOT NULL,
    `created_by` INTEGER NOT NULL,
    `created_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `created_by`(`created_by`),
    INDEX `target_doubt_id`(`target_doubt_id`),
    UNIQUE INDEX `unique_doubt_link`(`source_doubt_id`, `target_doubt_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `doubts` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `title` VARCHAR(255) NULL DEFAULT 'Untitled Doubt',
    `question` TEXT NOT NULL,
    `what_i_tried` TEXT NULL,
    `expected_format` ENUM('BRIEF', 'STEP_BY_STEP', 'CODE', 'LINKS') NULL DEFAULT 'BRIEF',
    `resource_link` VARCHAR(500) NULL,
    `image_url` VARCHAR(500) NULL,
    `subject_id` INTEGER NOT NULL,
    `module` VARCHAR(100) NULL,
    `topic` VARCHAR(255) NULL,
    `difficulty` ENUM('BEGINNER', 'INTERMEDIATE', 'ADVANCED') NULL DEFAULT 'BEGINNER',
    `tags` JSON NULL,
    `urgency` ENUM('LOW', 'MEDIUM', 'HIGH', 'CRITICAL') NULL DEFAULT 'MEDIUM',
    `related_to` ENUM('HOMEWORK', 'EXAM', 'LAB', 'PROJECT', 'CURIOSITY') NULL DEFAULT 'CURIOSITY',
    `due_date` DATE NULL,
    `note_id` INTEGER NULL,
    `asked_by` INTEGER NOT NULL,
    `created_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),
    `is_public` BOOLEAN NULL DEFAULT false,
    `is_anonymous` BOOLEAN NULL DEFAULT false,
    `target_faculty_id` INTEGER NULL,

    INDEX `asked_by`(`asked_by`),
    INDEX `fk_doubts_target_faculty`(`target_faculty_id`),
    INDEX `idx_doubts_subject`(`subject_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `enrollments` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `student_id` INTEGER NOT NULL,
    `subject_id` INTEGER NOT NULL,
    `enrolled_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `idx_enrollments_student`(`student_id`),
    INDEX `subject_id`(`subject_id`),
    UNIQUE INDEX `student_id`(`student_id`, `subject_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `event_feedbacks` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `event_id` INTEGER NOT NULL,
    `student_id` INTEGER NOT NULL,
    `rating` INTEGER NOT NULL,
    `feedback_text` TEXT NULL,
    `created_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `student_id`(`student_id`),
    UNIQUE INDEX `unique_event_feedback`(`event_id`, `student_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `events` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `title` VARCHAR(255) NOT NULL,
    `event_type` VARCHAR(50) NOT NULL,
    `description` TEXT NOT NULL,
    `date_time` DATETIME(0) NOT NULL,
    `end_date_time` DATETIME(0) NULL,
    `location` VARCHAR(255) NOT NULL,
    `pricing` VARCHAR(100) NOT NULL,
    `perks` TEXT NULL,
    `prerequisites` TEXT NULL,
    `speakers` TEXT NULL,
    `max_team_size` VARCHAR(50) NULL,
    `registration_link` VARCHAR(500) NULL,
    `cover_image` VARCHAR(500) NULL,
    `capacity` VARCHAR(50) NULL,
    `created_by` INTEGER NOT NULL,
    `created_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),
    `is_external` BOOLEAN NULL DEFAULT false,
    `external_organizer` VARCHAR(255) NULL,
    `hostel_accommodations` TEXT NULL,
    `contact_info` TEXT NULL,
    `registration_deadline` DATETIME(0) NULL,
    `transport_provided` BOOLEAN NULL DEFAULT false,
    `requires_approval` BOOLEAN NULL DEFAULT false,
    `food_provided` TEXT NULL,
    `certificates_provided` BOOLEAN NULL DEFAULT false,
    `social_links` TEXT NULL,
    `eligibility_criteria` TEXT NULL,
    `selection_process` TEXT NULL,
    `prize_pool` TEXT NULL,
    `entry_fee` VARCHAR(100) NULL,
    `requires_team` BOOLEAN NULL DEFAULT false,
    `itinerary` TEXT NULL,
    `is_feedback_enabled` BOOLEAN NULL DEFAULT false,

    INDEX `created_by`(`created_by`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `focus_sessions` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `is_active` BOOLEAN NULL DEFAULT false,
    `last_heartbeat` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),
    `session_minutes` INTEGER NULL DEFAULT 25,
    `total_today_minutes` INTEGER NULL DEFAULT 0,
    `sessions_today` INTEGER NULL DEFAULT 0,
    `session_date` DATE NULL,

    UNIQUE INDEX `user_id`(`user_id`),
    INDEX `idx_focus_active`(`is_active`),
    INDEX `idx_focus_user`(`user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `group_members` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `group_id` INTEGER NOT NULL,
    `user_id` INTEGER NOT NULL,
    `role` ENUM('ADMIN', 'MEMBER') NULL DEFAULT 'MEMBER',
    `joined_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `idx_group_members_group`(`group_id`),
    INDEX `idx_group_members_user`(`user_id`),
    UNIQUE INDEX `group_id`(`group_id`, `user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `group_messages` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `group_id` INTEGER NOT NULL,
    `user_id` INTEGER NOT NULL,
    `message` TEXT NOT NULL,
    `message_type` ENUM('TEXT', 'IMAGE', 'FILE', 'NOTE', 'PAPER', 'VIDEO') NULL DEFAULT 'TEXT',
    `attachment_url` VARCHAR(500) NULL,
    `attachment_name` VARCHAR(255) NULL,
    `shared_note_id` INTEGER NULL,
    `shared_paper_id` INTEGER NULL,
    `shared_video_id` INTEGER NULL,
    `is_pinned` BOOLEAN NULL DEFAULT false,
    `is_deleted` BOOLEAN NULL DEFAULT false,
    `created_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `idx_group_messages_group`(`group_id`),
    INDEX `user_id`(`user_id`),
    INDEX `idx_gm_shared_note`(`shared_note_id`),
    INDEX `idx_gm_shared_paper`(`shared_paper_id`),
    INDEX `idx_gm_shared_video`(`shared_video_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `idea_votes` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `idea_id` INTEGER NOT NULL,
    `user_id` INTEGER NOT NULL,
    `vote_type` ENUM('UP', 'DOWN') NOT NULL,
    `created_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `user_id`(`user_id`),
    UNIQUE INDEX `idea_id`(`idea_id`, `user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ideas` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `title` VARCHAR(255) NOT NULL,
    `content` TEXT NOT NULL,
    `author_id` INTEGER NOT NULL,
    `tags` JSON NULL,
    `tech_stack` TEXT NULL,
    `use_cases` TEXT NULL,
    `upvotes` INTEGER NULL DEFAULT 0,
    `created_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `idx_ideas_author`(`author_id`),
    INDEX `idx_ideas_upvotes`(`upvotes` DESC),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `knowledge_trails` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `title` VARCHAR(200) NOT NULL,
    `subject_id` INTEGER NULL,
    `description` TEXT NULL,
    `created_by` INTEGER NOT NULL,
    `is_public` BOOLEAN NULL DEFAULT true,
    `created_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),
    `difficulty` VARCHAR(50) NULL DEFAULT 'Beginner',
    `estimated_time` VARCHAR(100) NULL DEFAULT '30 mins',

    INDEX `created_by`(`created_by`),
    INDEX `subject_id`(`subject_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `note_chunks` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `note_id` INTEGER NOT NULL,
    `chunk_index` INTEGER NOT NULL,
    `content` TEXT NOT NULL,

    INDEX `idx_note_chunks_note`(`note_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `note_embeddings` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `chunk_id` INTEGER NOT NULL,
    `subject_id` INTEGER NOT NULL,
    `embedding` JSON NOT NULL,

    INDEX `chunk_id`(`chunk_id`),
    INDEX `idx_note_embeddings_subject`(`subject_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `notes` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `title` VARCHAR(255) NOT NULL,
    `description` TEXT NULL,
    `file_url` VARCHAR(500) NOT NULL,
    `subject_id` INTEGER NOT NULL,
    `uploaded_by` INTEGER NOT NULL,
    `page_count` INTEGER NULL DEFAULT 0,
    `difficulty_level` ENUM('BEGINNER', 'INTERMEDIATE', 'ADVANCED') NULL DEFAULT 'BEGINNER',
    `importance` ENUM('LOW', 'MEDIUM', 'HIGH', 'EXAM_CRITICAL') NULL DEFAULT 'MEDIUM',
    `tags` JSON NULL,
    `created_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),
    `unit` INTEGER NULL,
    `topics_covered` TEXT NULL,
    `exam_weightage` VARCHAR(100) NULL,
    `view_count` INTEGER NULL DEFAULT 0,
    `download_count` INTEGER NULL DEFAULT 0,
    `is_verified` BOOLEAN NULL DEFAULT false,

    INDEX `idx_notes_subject`(`subject_id`),
    INDEX `uploaded_by`(`uploaded_by`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `note_reviews` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `note_id` INTEGER NOT NULL,
    `ease_factor` DOUBLE NOT NULL DEFAULT 2.5,
    `interval` INTEGER NOT NULL DEFAULT 0,
    `next_review_date` DATE NOT NULL,
    `repetitions` INTEGER NOT NULL DEFAULT 0,
    `last_reviewed_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `idx_note_reviews_user`(`user_id`),
    INDEX `idx_note_reviews_note`(`note_id`),
    UNIQUE INDEX `unique_user_note_review`(`user_id`, `note_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `notifications` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `type` ENUM('DOUBT_REPLY', 'EVENT', 'REPUTATION', 'NOTE_UPLOAD', 'SYSTEM', 'GROUP_JOIN', 'GROUP_MESSAGE') NOT NULL,
    `title` VARCHAR(255) NOT NULL,
    `message` TEXT NULL,
    `link` VARCHAR(500) NULL,
    `is_read` BOOLEAN NULL DEFAULT false,
    `created_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `idx_notifications_read`(`is_read`),
    INDEX `idx_notifications_user`(`user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `platform_settings` (
    `setting_key` VARCHAR(100) NOT NULL,
    `setting_value` VARCHAR(255) NOT NULL,
    `updated_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),

    PRIMARY KEY (`setting_key`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `poll_options` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `poll_id` INTEGER NOT NULL,
    `option_text` VARCHAR(255) NOT NULL,
    `sort_order` INTEGER NULL DEFAULT 0,

    INDEX `poll_id`(`poll_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `poll_votes` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `poll_id` INTEGER NOT NULL,
    `option_id` INTEGER NOT NULL,
    `user_id` INTEGER NOT NULL,
    `created_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `option_id`(`option_id`),
    INDEX `user_id`(`user_id`),
    UNIQUE INDEX `unique_poll_vote`(`poll_id`, `user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `polls` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `author_id` INTEGER NOT NULL,
    `subject_id` INTEGER NULL,
    `question` TEXT NOT NULL,
    `poll_type` ENUM('OPINION', 'KNOWLEDGE_CHECK') NULL DEFAULT 'OPINION',
    `is_anonymous` BOOLEAN NULL DEFAULT false,
    `expires_at` TIMESTAMP(0) NULL,
    `created_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `author_id`(`author_id`),
    INDEX `subject_id`(`subject_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pomodoro_sessions` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `subject_id` INTEGER NULL,
    `duration_minutes` INTEGER NOT NULL,
    `completed_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `subject_id`(`subject_id`),
    INDEX `user_id`(`user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `reputation_log` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `points` INTEGER NOT NULL,
    `reason` VARCHAR(255) NULL,
    `created_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `idx_reputation_user`(`user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `revision_log` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `topic_id` INTEGER NOT NULL,
    `revised_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),
    `confidence` INTEGER NOT NULL,

    INDEX `topic_id`(`topic_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `revision_topics` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `subject_id` INTEGER NOT NULL,
    `topic_name` VARCHAR(255) NOT NULL,
    `learned_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),
    `next_revision_at` DATE NOT NULL,
    `revision_count` INTEGER NULL DEFAULT 0,
    `status` ENUM('PENDING', 'DONE') NULL DEFAULT 'PENDING',
    `ease_factor` DOUBLE NULL DEFAULT 2.5,
    `interval_days` INTEGER NULL DEFAULT 1,

    INDEX `subject_id`(`subject_id`),
    INDEX `user_id`(`user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `study_goals` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `subject_id` INTEGER NULL,
    `title` VARCHAR(255) NOT NULL,
    `target_date` DATE NULL,
    `is_completed` BOOLEAN NULL DEFAULT false,
    `created_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `subject_id`(`subject_id`),
    INDEX `user_id`(`user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `study_groups` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(255) NOT NULL,
    `description` TEXT NULL,
    `subject` VARCHAR(100) NULL,
    `color` VARCHAR(20) NULL DEFAULT '#3b82f6',
    `max_members` INTEGER NULL DEFAULT 20,
    `created_by` INTEGER NOT NULL,
    `created_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `created_by`(`created_by`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `study_plans` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `day_of_week` ENUM('MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY') NOT NULL,
    `start_time` TIME(0) NOT NULL,
    `end_time` TIME(0) NOT NULL,
    `subject_id` INTEGER NULL,
    `label` VARCHAR(100) NOT NULL,
    `color` VARCHAR(20) NULL DEFAULT '#6366f1',
    `created_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `subject_id`(`subject_id`),
    INDEX `user_id`(`user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `study_streaks` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `current_streak` INTEGER NULL DEFAULT 0,
    `longest_streak` INTEGER NULL DEFAULT 0,
    `last_study_date` DATE NULL,

    UNIQUE INDEX `unique_user_streak`(`user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `subject_connections` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `subject_a_id` INTEGER NOT NULL,
    `subject_b_id` INTEGER NOT NULL,
    `connection_type` VARCHAR(50) NOT NULL,
    `description` TEXT NULL,
    `created_by` INTEGER NOT NULL,
    `created_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `created_by`(`created_by`),
    INDEX `subject_b_id`(`subject_b_id`),
    UNIQUE INDEX `unique_connection`(`subject_a_id`, `subject_b_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `subjects` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `course_code` VARCHAR(20) NOT NULL,
    `section` VARCHAR(20) NOT NULL DEFAULT 'A',
    `name` VARCHAR(255) NOT NULL,
    `department` VARCHAR(100) NOT NULL,
    `semester` INTEGER NULL,
    `faculty_id` INTEGER NOT NULL,
    `created_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `faculty_id`(`faculty_id`),
    INDEX `idx_subjects_course_code`(`course_code`),
    INDEX `idx_subjects_department`(`department`),
    UNIQUE INDEX `course_code`(`course_code`, `section`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `trail_nodes` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `trail_id` INTEGER NOT NULL,
    `doubt_id` INTEGER NOT NULL,
    `sort_order` INTEGER NULL DEFAULT 0,
    `note` TEXT NULL,
    `created_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `doubt_id`(`doubt_id`),
    INDEX `trail_id`(`trail_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `users` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` VARCHAR(50) NOT NULL,
    `email` VARCHAR(255) NULL,
    `password_hash` VARCHAR(255) NOT NULL,
    `name` VARCHAR(255) NOT NULL,
    `role` ENUM('STUDENT', 'TEACHER', 'ADMIN') NOT NULL,
    `department` VARCHAR(100) NULL,
    `reputation_points` INTEGER NULL DEFAULT 0,
    `avatar_url` VARCHAR(500) NULL,
    `created_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),
    `bio` TEXT NULL,
    `github_url` VARCHAR(255) NULL,
    `linkedin_url` VARCHAR(255) NULL,
    `twitter_url` VARCHAR(255) NULL,
    `website_url` VARCHAR(255) NULL,
    `skills` VARCHAR(500) NULL,
    `study_goal` VARCHAR(255) NULL,
    `office_hours` VARCHAR(255) NULL,
    `endorsements` INTEGER NULL DEFAULT 0,
    `current_streak` INTEGER NULL DEFAULT 0,
    `mentorship_status` ENUM('AVAILABLE', 'SEEKING', 'NONE') NULL DEFAULT 'NONE',
    `email_verified` BOOLEAN NULL DEFAULT false,
    `login_attempts` INTEGER NULL DEFAULT 0,
    `locked_until` TIMESTAMP(0) NULL,
    `password_reset_token` VARCHAR(255) NULL,
    `password_reset_expires` TIMESTAMP(0) NULL,
    `last_login_at` TIMESTAMP(0) NULL,
    `scopus_id` VARCHAR(100) NULL,
    `google_scholar_url` VARCHAR(255) NULL,
    `publications` TEXT NULL,
    `research_interests` TEXT NULL,
    `ongoing_projects` TEXT NULL,
    `education_background` TEXT NULL,
    `awards_recognitions` TEXT NULL,
    `teaching_philosophy` TEXT NULL,
    `availability_status` VARCHAR(100) NULL,
    `patents` TEXT NULL,
    `speaking_engagements` TEXT NULL,
    `professional_memberships` TEXT NULL,
    `consultancy_work` TEXT NULL,
    `subjects_taught_historically` TEXT NULL,
    `projects` TEXT NULL,
    `certifications` TEXT NULL,
    `achievements` TEXT NULL,
    `resume_url` VARCHAR(500) NULL,
    `portfolio_url` VARCHAR(500) NULL,
    `current_semester` INTEGER NULL,
    `career_goals` TEXT NULL,
    `extracurriculars` TEXT NULL,
    `preferred_roles` VARCHAR(500) NULL,
    `internship_experience` TEXT NULL,
    `competitions` TEXT NULL,
    `languages` VARCHAR(255) NULL,
    `volunteer_work` TEXT NULL,
    `study_preferences` VARCHAR(255) NULL,

    UNIQUE INDEX `user_id`(`user_id`),
    UNIQUE INDEX `email`(`email`),
    INDEX `idx_users_reputation`(`reputation_points` DESC),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `daily_metrics` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `date` DATE NOT NULL,
    `focus_minutes` INTEGER NOT NULL DEFAULT 0,
    `productivity_score` INTEGER NOT NULL DEFAULT 0,
    `revisions_completed` INTEGER NOT NULL DEFAULT 0,
    `goals_completed` INTEGER NOT NULL DEFAULT 0,

    INDEX `idx_daily_metrics_user`(`user_id`),
    UNIQUE INDEX `unique_user_date_metrics`(`user_id`, `date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `videos` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `title` VARCHAR(255) NOT NULL,
    `description` TEXT NULL,
    `youtube_url` VARCHAR(500) NOT NULL,
    `youtube_id` VARCHAR(50) NOT NULL,
    `video_type` ENUM('SINGLE', 'PLAYLIST') NOT NULL DEFAULT 'SINGLE',
    `thumbnail_url` VARCHAR(500) NULL,
    `difficulty_level` ENUM('BEGINNER', 'INTERMEDIATE', 'ADVANCED') NULL DEFAULT 'BEGINNER',
    `importance` ENUM('LOW', 'MEDIUM', 'HIGH', 'EXAM_CRITICAL') NULL DEFAULT 'MEDIUM',
    `tags` JSON NULL,
    `timestamps` JSON NULL,
    `subject_id` INTEGER NOT NULL,
    `note_id` INTEGER NULL,
    `uploaded_by` INTEGER NOT NULL,
    `created_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `idx_videos_note`(`note_id`),
    INDEX `idx_videos_subject`(`subject_id`),
    INDEX `uploaded_by`(`uploaded_by`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `question_papers` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `title` VARCHAR(255) NOT NULL,
    `exam_type` ENUM('MID_TERM', 'END_SEMESTER', 'UNIT_TEST', 'ASSIGNMENT', 'PRACTICE') NOT NULL,
    `year` INTEGER NOT NULL,
    `file_url` VARCHAR(500) NOT NULL,
    `has_solution` BOOLEAN NULL DEFAULT false,
    `subject_id` INTEGER NOT NULL,
    `uploaded_by` INTEGER NOT NULL,
    `created_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `subject_id`(`subject_id`),
    INDEX `uploaded_by`(`uploaded_by`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `reports` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `reporter_id` INTEGER NOT NULL,
    `item_type` ENUM('DOUBT', 'ANSWER', 'IDEA', 'GROUP_MESSAGE', 'NOTE') NOT NULL,
    `item_id` INTEGER NOT NULL,
    `reason` TEXT NOT NULL,
    `status` ENUM('PENDING', 'REVIEWED', 'RESOLVED', 'DISMISSED') NULL DEFAULT 'PENDING',
    `created_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `reports_reporter_id_idx`(`reporter_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `group_join_requests` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `group_id` INTEGER NOT NULL,
    `user_id` INTEGER NOT NULL,
    `message` TEXT NULL,
    `status` ENUM('PENDING', 'APPROVED', 'REJECTED') NULL DEFAULT 'PENDING',
    `created_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `group_join_requests_group_id_idx`(`group_id`),
    INDEX `group_join_requests_user_id_idx`(`user_id`),
    UNIQUE INDEX `group_join_requests_group_id_user_id_key`(`group_id`, `user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `trail_progress` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `trail_id` INTEGER NOT NULL,
    `node_id` INTEGER NOT NULL,
    `completed_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `trail_progress_user_id_idx`(`user_id`),
    INDEX `trail_progress_trail_id_idx`(`trail_id`),
    INDEX `trail_progress_node_id_idx`(`node_id`),
    UNIQUE INDEX `trail_progress_user_id_node_id_key`(`user_id`, `node_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `note_ratings` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `note_id` INTEGER NOT NULL,
    `user_id` INTEGER NOT NULL,
    `rating` INTEGER NOT NULL,
    `review` TEXT NULL,
    `created_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `idx_note_ratings_note`(`note_id`),
    UNIQUE INDEX `unique_note_user_rating`(`note_id`, `user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `trail_comments` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `trail_id` INTEGER NOT NULL,
    `node_id` INTEGER NOT NULL,
    `user_id` INTEGER NOT NULL,
    `content` TEXT NOT NULL,
    `parent_id` INTEGER NULL,
    `created_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `idx_trail_comments_trail`(`trail_id`),
    INDEX `idx_trail_comments_node`(`node_id`),
    INDEX `idx_trail_comments_user`(`user_id`),
    INDEX `idx_trail_comments_parent`(`parent_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `trail_views` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `trail_id` INTEGER NOT NULL,
    `user_id` INTEGER NOT NULL,
    `viewed_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `idx_trail_views_trail`(`trail_id`),
    INDEX `idx_trail_views_user`(`user_id`),
    INDEX `idx_trail_views_date`(`viewed_at`),
    UNIQUE INDEX `unique_trail_user_view`(`trail_id`, `user_id`, `viewed_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `quick_notes` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `content` TEXT NOT NULL,
    `color` VARCHAR(20) NULL DEFAULT '#dbeafe',
    `pinned` BOOLEAN NULL DEFAULT false,
    `created_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),
    `updated_at` TIMESTAMP(0) NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `idx_quick_notes_user`(`user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `activity_log` ADD CONSTRAINT `activity_log_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `admin_audit_log` ADD CONSTRAINT `admin_audit_log_ibfk_1` FOREIGN KEY (`admin_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `annotations` ADD CONSTRAINT `annotations_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `annotations` ADD CONSTRAINT `annotations_ibfk_2` FOREIGN KEY (`note_id`) REFERENCES `notes`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `bookmarks` ADD CONSTRAINT `bookmarks_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `bookmarks` ADD CONSTRAINT `bookmarks_ibfk_2` FOREIGN KEY (`collection_id`) REFERENCES `collections`(`id`) ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `collections` ADD CONSTRAINT `collections_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `comment_votes` ADD CONSTRAINT `comment_votes_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `comment_votes` ADD CONSTRAINT `comment_votes_ibfk_2` FOREIGN KEY (`comment_id`) REFERENCES `comments`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `comments` ADD CONSTRAINT `comments_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `comments` ADD CONSTRAINT `comments_ibfk_2` FOREIGN KEY (`parent_id`) REFERENCES `comments`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `content_cross_refs` ADD CONSTRAINT `content_cross_refs_ibfk_1` FOREIGN KEY (`related_subject_id`) REFERENCES `subjects`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `content_cross_refs` ADD CONSTRAINT `content_cross_refs_ibfk_2` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `doubt_answers` ADD CONSTRAINT `doubt_answers_ibfk_1` FOREIGN KEY (`doubt_id`) REFERENCES `doubts`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `doubt_answers` ADD CONSTRAINT `doubt_answers_ibfk_2` FOREIGN KEY (`answered_by`) REFERENCES `users`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `doubt_links` ADD CONSTRAINT `doubt_links_ibfk_1` FOREIGN KEY (`source_doubt_id`) REFERENCES `doubts`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `doubt_links` ADD CONSTRAINT `doubt_links_ibfk_2` FOREIGN KEY (`target_doubt_id`) REFERENCES `doubts`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `doubt_links` ADD CONSTRAINT `doubt_links_ibfk_3` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `doubts` ADD CONSTRAINT `doubts_ibfk_1` FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `doubts` ADD CONSTRAINT `doubts_ibfk_2` FOREIGN KEY (`asked_by`) REFERENCES `users`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `doubts` ADD CONSTRAINT `fk_doubts_target_faculty` FOREIGN KEY (`target_faculty_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `enrollments` ADD CONSTRAINT `enrollments_ibfk_1` FOREIGN KEY (`student_id`) REFERENCES `users`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `enrollments` ADD CONSTRAINT `enrollments_ibfk_2` FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `event_feedbacks` ADD CONSTRAINT `event_feedbacks_ibfk_1` FOREIGN KEY (`event_id`) REFERENCES `events`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `event_feedbacks` ADD CONSTRAINT `event_feedbacks_ibfk_2` FOREIGN KEY (`student_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `events` ADD CONSTRAINT `events_ibfk_1` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `focus_sessions` ADD CONSTRAINT `focus_sessions_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `group_members` ADD CONSTRAINT `group_members_ibfk_1` FOREIGN KEY (`group_id`) REFERENCES `study_groups`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `group_members` ADD CONSTRAINT `group_members_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `group_messages` ADD CONSTRAINT `group_messages_ibfk_1` FOREIGN KEY (`group_id`) REFERENCES `study_groups`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `group_messages` ADD CONSTRAINT `group_messages_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `group_messages` ADD CONSTRAINT `fk_gm_shared_note` FOREIGN KEY (`shared_note_id`) REFERENCES `notes`(`id`) ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `group_messages` ADD CONSTRAINT `fk_gm_shared_paper` FOREIGN KEY (`shared_paper_id`) REFERENCES `question_papers`(`id`) ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `group_messages` ADD CONSTRAINT `fk_gm_shared_video` FOREIGN KEY (`shared_video_id`) REFERENCES `videos`(`id`) ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `idea_votes` ADD CONSTRAINT `idea_votes_ibfk_1` FOREIGN KEY (`idea_id`) REFERENCES `ideas`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `idea_votes` ADD CONSTRAINT `idea_votes_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `ideas` ADD CONSTRAINT `ideas_ibfk_1` FOREIGN KEY (`author_id`) REFERENCES `users`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `knowledge_trails` ADD CONSTRAINT `knowledge_trails_ibfk_1` FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `knowledge_trails` ADD CONSTRAINT `knowledge_trails_ibfk_2` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `note_chunks` ADD CONSTRAINT `note_chunks_ibfk_1` FOREIGN KEY (`note_id`) REFERENCES `notes`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `note_embeddings` ADD CONSTRAINT `note_embeddings_ibfk_1` FOREIGN KEY (`chunk_id`) REFERENCES `note_chunks`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `note_embeddings` ADD CONSTRAINT `note_embeddings_ibfk_2` FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `notes` ADD CONSTRAINT `notes_ibfk_1` FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `notes` ADD CONSTRAINT `notes_ibfk_2` FOREIGN KEY (`uploaded_by`) REFERENCES `users`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `note_reviews` ADD CONSTRAINT `note_reviews_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `note_reviews` ADD CONSTRAINT `note_reviews_note_id_fkey` FOREIGN KEY (`note_id`) REFERENCES `notes`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `notifications` ADD CONSTRAINT `notifications_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `poll_options` ADD CONSTRAINT `poll_options_ibfk_1` FOREIGN KEY (`poll_id`) REFERENCES `polls`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `poll_votes` ADD CONSTRAINT `poll_votes_ibfk_1` FOREIGN KEY (`poll_id`) REFERENCES `polls`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `poll_votes` ADD CONSTRAINT `poll_votes_ibfk_2` FOREIGN KEY (`option_id`) REFERENCES `poll_options`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `poll_votes` ADD CONSTRAINT `poll_votes_ibfk_3` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `polls` ADD CONSTRAINT `polls_ibfk_1` FOREIGN KEY (`author_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `polls` ADD CONSTRAINT `polls_ibfk_2` FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `pomodoro_sessions` ADD CONSTRAINT `pomodoro_sessions_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `pomodoro_sessions` ADD CONSTRAINT `pomodoro_sessions_ibfk_2` FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `reputation_log` ADD CONSTRAINT `reputation_log_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `revision_log` ADD CONSTRAINT `revision_log_ibfk_1` FOREIGN KEY (`topic_id`) REFERENCES `revision_topics`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `revision_topics` ADD CONSTRAINT `revision_topics_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `revision_topics` ADD CONSTRAINT `revision_topics_ibfk_2` FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `study_goals` ADD CONSTRAINT `study_goals_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `study_goals` ADD CONSTRAINT `study_goals_ibfk_2` FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `study_groups` ADD CONSTRAINT `study_groups_ibfk_1` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `study_plans` ADD CONSTRAINT `study_plans_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `study_plans` ADD CONSTRAINT `study_plans_ibfk_2` FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `study_streaks` ADD CONSTRAINT `study_streaks_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `subject_connections` ADD CONSTRAINT `subject_connections_ibfk_1` FOREIGN KEY (`subject_a_id`) REFERENCES `subjects`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `subject_connections` ADD CONSTRAINT `subject_connections_ibfk_2` FOREIGN KEY (`subject_b_id`) REFERENCES `subjects`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `subject_connections` ADD CONSTRAINT `subject_connections_ibfk_3` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `subjects` ADD CONSTRAINT `subjects_ibfk_1` FOREIGN KEY (`faculty_id`) REFERENCES `users`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `trail_nodes` ADD CONSTRAINT `trail_nodes_ibfk_1` FOREIGN KEY (`trail_id`) REFERENCES `knowledge_trails`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `trail_nodes` ADD CONSTRAINT `trail_nodes_ibfk_2` FOREIGN KEY (`doubt_id`) REFERENCES `doubts`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `daily_metrics` ADD CONSTRAINT `daily_metrics_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `videos` ADD CONSTRAINT `videos_ibfk_1` FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `videos` ADD CONSTRAINT `videos_ibfk_2` FOREIGN KEY (`note_id`) REFERENCES `notes`(`id`) ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `videos` ADD CONSTRAINT `videos_ibfk_3` FOREIGN KEY (`uploaded_by`) REFERENCES `users`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `question_papers` ADD CONSTRAINT `question_papers_ibfk_1` FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `question_papers` ADD CONSTRAINT `question_papers_ibfk_2` FOREIGN KEY (`uploaded_by`) REFERENCES `users`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `reports` ADD CONSTRAINT `reports_reporter_id_fkey` FOREIGN KEY (`reporter_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `group_join_requests` ADD CONSTRAINT `group_join_requests_group_id_fkey` FOREIGN KEY (`group_id`) REFERENCES `study_groups`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `group_join_requests` ADD CONSTRAINT `group_join_requests_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE `trail_progress` ADD CONSTRAINT `trail_progress_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `trail_progress` ADD CONSTRAINT `trail_progress_trail_id_fkey` FOREIGN KEY (`trail_id`) REFERENCES `knowledge_trails`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `trail_progress` ADD CONSTRAINT `trail_progress_node_id_fkey` FOREIGN KEY (`node_id`) REFERENCES `trail_nodes`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `note_ratings` ADD CONSTRAINT `note_ratings_note_id_fkey` FOREIGN KEY (`note_id`) REFERENCES `notes`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `note_ratings` ADD CONSTRAINT `note_ratings_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `trail_comments` ADD CONSTRAINT `trail_comments_trail_id_fkey` FOREIGN KEY (`trail_id`) REFERENCES `knowledge_trails`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `trail_comments` ADD CONSTRAINT `trail_comments_node_id_fkey` FOREIGN KEY (`node_id`) REFERENCES `trail_nodes`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `trail_comments` ADD CONSTRAINT `trail_comments_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `trail_comments` ADD CONSTRAINT `trail_comments_parent_id_fkey` FOREIGN KEY (`parent_id`) REFERENCES `trail_comments`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `trail_views` ADD CONSTRAINT `trail_views_trail_id_fkey` FOREIGN KEY (`trail_id`) REFERENCES `knowledge_trails`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `trail_views` ADD CONSTRAINT `trail_views_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `quick_notes` ADD CONSTRAINT `quick_notes_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
