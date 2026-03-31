# Product Requirements Document (PRD) - Project_Noteflow

## 1. Document Control & Executive Summary
### 1.1 Document History
- **Version:** 1.0.0
- **Status:** Final Draft
- **Date:** March 2026
- **Prepared By:** Project Noteflow Team

### 1.2 Executive Summary
Project Noteflow is an advanced, AI-driven educational platform designed primarily for students and faculty of higher education institutions (e.g., Vel Tech). It acts as a comprehensive academic ecosystem that seamlessly integrates resource sharing (notes, videos, question papers), interactive learning resolution (doubts forum with AI and expert answers), academic event management, collaborative study groups, and personal productivity tools (Pomodoro, Planner, Goals). 
The platform heavily emphasizes gamification (reputation points, streaks) to foster engagement. Furthermore, it incorporates college-specific live updates and provides granular administrative capabilities for modular feature toggling.

## 2. Platform Vision and Objectives
### 2.1 Vision Statement
To democratize and streamline the flow of academic knowledge within university ecosystems by creating a unified, highly engaging, and intelligent platform that bridges the gap between students, faculty, and institutional resources.

### 2.2 Core Objectives
- **Centralized Knowledge Hub:** Provide a single repository for all academic materials, meticulously organized by branch, semester, course code, and faculty.
- **AI-Enhanced Learning:** Leverage Large Language Models and embedding technologies to parse uploaded documents, answer student queries automatically, and provide smart semantic searches.
- **Engagement through Gamification:** Implement a reputation system, study streaks, and leaderboards to incentivize resource sharing and active participation in forums.
- **Institutional Integration:** Seamlessly pull live updates from college portals (e.g., veltech.edu.in) to keep students informed in real time.
- **Personalized Productivity:** Offer students integrated tools like focus/pomodoro timers, revision logs, and personalized study planners to manage their academic journey effectively.

## 3. Target Demographics & User Personas
### 3.1 Primary Persona: The Student
- **Demographic:** Undergraduate and Postgraduate students.
- **Needs:** Quick access to high-quality notes and past question papers; immediate doubt resolution; a way to track daily study goals and classes; notifications for upcoming college events.
- **Pain Points:** Scattered resources across WhatsApp groups, hard-to-find previous year papers, unanswered academic questions, and lack of motivation.
- **Platform Value:** A centralized library with search, an AI-assisted doubt forum, gamified study streaks, and interactive peers.

### 3.2 Secondary Persona: The Faculty/Teacher
- **Demographic:** Professors, Assistant Professors, and Teaching Assistants.
- **Needs:** A streamlined way to distribute course materials securely; monitoring student engagement; answering complex doubts efficiently; showcasing their research, publications, and professional background.
- **Pain Points:** Repetitive questions from multiple students, difficulty tracking who has viewed the materials, and fragmented communication channels.
- **Platform Value:** Dedicated upload areas, AI-prioritized doubts targeting specific faculty, detailed profile pages highlighting academic achievements, and analytics on note usage.

### 3.3 Tertiary Persona: The Administrator
- **Demographic:** University IT staff or Platform Managers.
- **Needs:** Content moderation, feature toggling (enabling/disabling modules like Notes, Planner, etc. globally), managing user roles, and overseeing platform health.
- **Pain Points:** Hard-coded platforms requiring developer intervention for every small change.
- **Platform Value:** A robust admin panel to dynamically toggle features, assigning roles, and monitoring system integrity without writing code.

---

## 4. Scope and Features Specifications

### 4.1 User Authentication and Authorization
#### 4.1.1 Overview
The platform supports explicit role-based access control (RBAC). The three primary roles are: STUDENT, TEACHER, and ADMIN.

#### 4.1.2 Functional Requirements
- **FR_AUTH_01:** Users must be able to register using their university email or personal credentials.
- **FR_AUTH_02:** Passwords must be hashed using bcrypt before storage.
- **FR_AUTH_03:** JWT-based authentication must be used for securing API routes with strict role validation.
- **FR_AUTH_04:** During registration, users must select their primary role (Student or Teacher).
- **FR_AUTH_05:** Admin roles can only be assigned manually via the database or by an existing Super Admin.

#### 4.1.3 Acceptance Criteria
- Given a user attempts to access a protected route (e.g., `/api/upload`), When the request lacks a valid JWT, Then the system returns a 401 Unauthorized response.
- Given a user registers as a Teacher, When they complete signup, Then their profile reflects `role: TEACHER` and they are presented with the Teacher onboarding flow.

---

### 4.2 Comprehensive User Profiles
#### 4.2.1 Overview
Profiles are heavily customized based on the user's role. A unified database schema caters to both but exposes completely different UI paradigms.

#### 4.2.2 Student Specific Fields
- **Personal Details:** Name, Bio, Avatar, Reputation Points, Current Streak.
- **Academic Details:** Current Semester, Department, Career Goals, Study Preferences, Languages.
- **Professional/Extracurricular:** Resume URL, Portfolio URL, Projects, Certifications, Achievements, Internship Experience, Competitions, Volunteer Work.
- **External Links:** GitHub, LinkedIn, Twitter, Website.

#### 4.2.3 Teacher Specific Fields
- **Personal/Professional Details:** Name, Bio, Avatar, Availability Status, Office Hours.
- **Academic Showcase:** Scopus ID, Google Scholar URL, Education Background, Teaching Philosophy, Subjects Taught Historically.
- **Research & Innovations:** Publications, Research Interests, Ongoing Projects, Patents, Consultancy Work, Professional Memberships, Awards & Recognitions, Speaking Engagements.

#### 4.2.4 Acceptance Criteria
- Given a user views a valid Teacher's profile, When the page renders, Then the UI dynamically displays sections for "Publications", "Patents", and "Google Scholar", completely hiding student-specific sections like "Extracurriculars".
- Given a user updates their profile, When they submit the form, Then the API aggressively sanitizes all URL fields and updates the corresponding JSON/Text blocks in the database.

---

### 4.3 The Library: Notes, Videos, and Question Papers
#### 4.3.1 Overview
The library is the core repository, dynamically hiding or showing metadata based on strict business logic.

#### 4.3.2 Functional Requirements
- **FR_LIB_01:** Users can upload Notes (PDF, DOCX) and Question Papers.
- **FR_LIB_02:** Content requires metadata: Subject (Course Code), Title, Description.
- **FR_LIB_03:** For First-Year Subjects, the UI must strictly HIDE the uploading Teacher's name on content cards to maintain centralized anonymity, highlighting only the Course Code.
- **FR_LIB_04:** Added support for 'Question Papers' explicitly, requiring metadata such as: Exam Type (Mid-Term, End-Term), Year, and whether Solutions are included.
- **FR_LIB_05:** Videos can be uploaded via exact YouTube URL matching, extracting the `youtube_id` directly for the `videos` table.
- **FR_LIB_06:** All documents uploaded locally (e.g., `/uploads/`) must be correctly served statically by Next.js without throwing 404 errors.

#### 4.3.3 Acceptance Criteria
- Given a student uploads a Note for a first-year subject (e.g., Code: GE101), When the note is displayed in the feed, Then the `uploaded_by` field is obfuscated on the frontend.
- Given a user views the Library, When they select the "Question Papers" tab, Then the UI lists only items where `type=QUESTION_PAPER`, showing the Exam Year and Exam Type badges.

---

### 4.4 AI-Powered Document Analysis & Embedding Search
#### 4.4.1 Overview
To make learning seamless, uploaded notes are parsed, chunked, and embedded into vector representations to allow AI-powered semantic search and QA.

#### 4.4.2 Functional Requirements
- **FR_AI_01:** Upon Note upload, a background worker parses the PDF/Word document extracting pure text.
- **FR_AI_02:** Text is split into logical overlapping chunks and saved in `note_chunks`.
- **FR_AI_03:** An embedding model (e.g., HuggingFace inference) generates vectors for each chunk, saved to `note_embeddings`.
- **FR_AI_04:** When a user asks a doubt, the system performs a semantic similarity search across embeddings to append context for the LLM.

#### 4.4.3 Acceptance Criteria
- Given a 50-page PDF note is uploaded, When the background process completes, Then the `note_chunks` table contains approximately 50-150 chunks linked to that note ID.
- Given a user searches "What is dynamic programming?", When queried, Then the platform returns exact document paragraphs matching the semantic meaning, even if keyword matching fails.

---

### 4.5 The Doubts Forum & QA Ecosystem
#### 4.5.1 Overview
A stack-overflow style question and answer forum heavily augmented by AI and gamification.

#### 4.5.2 Functional Requirements
- **FR_DBT_01:** Users can ask Doubts containing Title, Question, Expected Format (Brief/Step-by-step), Urgency, Target Faculty (optional), Subject ID, Tags, and Image links.
- **FR_DBT_02:** Doubts can be "Anonymous" or "Public".
- **FR_DBT_03:** AI Auto-Answer: Upon submission, if enabled, an AI agent immediately provides an answer utilizing the `note_embeddings` context. The answer is marked `is_ai_generated: true`.
- **FR_DBT_04:** Students and Faculty can provide human answers. Faculty answers receive a specialized "Faculty Verified" badge (`teacher_status` enum).
- **FR_DBT_05:** Users can upvote Doubts and Answers.
- **FR_DBT_06:** Doubt Linking: Users can map connection edges between doubts (Prerequisite, Builds On, Related) via the `doubt_links` table.

#### 4.5.3 Acceptance Criteria
- Given a student submits a high-urgency doubt tagged to a specific Teacher, When submitted, Then the Teacher receives an immediate notification in their dashboard.
- Given a doubt has an AI-generated answer, When a Teacher approves it, Then the answer state is updated to `APPROVED` and it bubbles to the top of the UI.

---

### 4.6 Events Management & College Updates
#### 4.6.1 Overview
Consolidated timeline for college events, technical symposiums, and internal workshops.

#### 4.6.2 Functional Requirements
- **FR_EVT_01:** Any authorized user (mostly Teachers/Admins) can create Events.
- **FR_EVT_02:** Event Schema must include: Title, Description, Date/Time, Location, Pricing, Perks, Prerequisites, Capacity, Speaker Information, Link, and External flags.
- **FR_EVT_03:** Event Feedbacks: Users who attend can leave ratings and feedback in the `event_feedbacks` table post-event.
- **FR_EVT_04:** College Updates Integration: The homepage must feature a "Live Activity / Updates" banner that scrapes or ingests daily updates from the institution's official site (e.g., https://www.veltech.edu.in/).

#### 4.6.3 Acceptance Criteria
- Given a student wishes to attend an event, When they view the event details, Then they can clearly see if "Transport is provided", "Food is provided", and the "Prize Pool".
- Given the homepage is loaded, When the College Updates worker has executed recently, Then the latest 3 news items from the official college portal are displayed smoothly in a marquee or card slider.

---

### 4.7 Personal Productivity: Planner, Goals, and Focus
#### 4.7.1 Overview
Built-in tools keeping users within the ecosystem instead of migrating to generic calendar apps.

#### 4.7.2 Functional Requirements
- **FR_PROD_01:** Study Goals: Users set short-term/long-term goals with target dates (`study_goals`).
- **FR_PROD_02:** Study Plans: A visual weekly timetable mapping `day_of_week`, `start_time`, `end_time` to subjects indicating when classes or self-study periods occur.
- **FR_PROD_03:** Focus / Pomodoro Sessions: Implementing an interactive Pomodoro timer on the frontend. When a session finishes, it logs `duration_minutes` into `pomodoro_sessions`.
- **FR_PROD_04:** Real-time synchronization of `focus_sessions` table to show a live "Study Room" or "Who is focusing right now" UI component.

#### 4.7.3 Acceptance Criteria
- Given a user starts a 25-minute Pomodoro, When the timer naturally expires, Then the database records a 25-minute entry linked to their user ID and the specific Subject ID they studied.
- Given a user opens the Planner, When they view the Weekly grid, Then colored blocks corresponding to their `study_plans` table completely render the timetable.

---

### 4.8 Groups, Collections, and Social Sharing
#### 4.8.1 Overview
Fostering community collaboration.

#### 4.8.2 Functional Requirements
- **FR_COL_01:** Users can bookmark any item (Note, Video, Doubt, Idea).
- **FR_COL_02:** Bookmarks can be grouped into personal Collections (`collections` table) with custom colors and descriptions.
- **FR_COL_03:** Study Groups: Virtual rooms (`study_groups` table) allowing up to a defined max capacity. Users can join as Members or Admins.
- **FR_COL_04:** Group Messages: Real-time or polled chat functionality bounded within the specific selected group (`group_messages`).

#### 4.8.3 Acceptance Criteria
- Given a user views a Note, When they click "Add to Collection", Then a modal appears allowing them to select an existing collection or create a new one.
- Given a Study Group exists, When a non-member attempts to read its messages via API, Then the backend rejects the request returning a 403 Forbidden.

---

### 4.9 Gamification: Reputation and Streaks
#### 4.9.1 Overview
Driving retention through psychological loops and external validation.

#### 4.9.2 Functional Requirements
- **FR_GAM_01:** Reputation points are awarded dynamically via the `reputation_log`. 
- **Point Triggers:** Asking a Doubt (+5), Answering (+15), Uploading Note (+20), Creating a Poll (+5), Winning Upvotes (+2 per upvote).
- **FR_GAM_02:** Study Streaks: Calculated daily. If a user logs a pomodoro session or interacts with notes for > 15 mins a day, `current_streak` increments.
- **FR_GAM_03:** If a calendar day is missed, `current_streak` resets to 0, though `longest_streak` is retained.

#### 4.9.3 Acceptance Criteria
- Given a user has 10 points, When their answer receives an upvote, Then their global `reputation_points` aggregate becomes 12, and a new record is added to `reputation_log`.

---

### 4.10 Polls & Ideas Forum
#### 4.10.1 Overview
Crowdsourcing opinions and feature requests natively.

#### 4.10.2 Functional Requirements
- **FR_POL_01:** Poll API: Endpoints for creating polls with `question`, `poll_type`, and multiple `poll_options` (with sorting).
- **FR_POL_02:** Users can vote on options (`poll_votes`). A user can only vote once per poll (composite unique constraint).
- **FR_POL_03:** Ideas Hub: A miniature Reddit-clone where users post ideas, tag them, and community upvotes/downvotes via `idea_votes`.

#### 4.10.3 Acceptance Criteria
- Given a user has voted on Option A, When they attempt to vote on Option B in the same poll, Then the system either overwrites the previous vote or rejects it based on predefined polling configuration.

---

### 4.11 Navigation & Floating Notifications
#### 4.11.1 Overview
UI paradigms that maximize screen real estate and user awareness.

#### 4.11.2 Functional Requirements
- **FR_NAV_01:** Floating Notification Bell: The notification bell must be decoupled from the static header. It must float on the bottom-right or bottom-left corner of the screen using absolute/fixed positioning.
- **FR_NAV_02:** Notifications must push events asynchronously to this bell component. Types include: Doubt Replies, Event Updates, Reputation Milestones, System Alerts.
- **FR_NAV_03:** Clicking the floating bell expands a popover listing unread notifications.

#### 4.11.3 Acceptance Criteria
- Given a user is scrolled 500vh down the Events page, When they look at the screen, Then the Floating Notification Bell remains persistently visible in the viewport corner.

---

### 4.12 Administrator Controls & Under Construction States
#### 4.12.1 Overview
Empowering operators to gracefully manage feature downtimes without deploying code changes.

#### 4.12.2 Functional Requirements
- **FR_ADM_01:** Platform Settings: Global key-value store in the database (`platform_settings` table).
- **FR_ADM_02:** Feature Disabling: Keys such as `FEATURE_DOUBTS_ENABLED` can be set to "false".
- **FR_ADM_03:** Under Construction UI: If a feature is disabled, the layout shell (sidebar, topbar) MUST STILL show the navigation tab.
- **FR_ADM_04:** When a user navigates to the disabled route, the frontend router dynamically intercepts and renders a standard `FeatureDisabledState.tsx` component instead of throwing a 404 or redirecting.

#### 4.12.3 Acceptance Criteria
- Given the Admin disables the "Planner" feature, When a user clicks the "Planner" tab in the sidebar, Then the route `/planner` resolves to a beautiful "This feature is currently under construction" graphic within the standard app shell.

---

### 4.13 Advanced Features: Knowledge Trails & Revision
#### 4.13.1 Overview
Guiding students through curated paths of learning.

#### 4.13.2 Functional Requirements
- **FR_TRAIL_01:** Knowledge Trails: Users can compile an ordered list of Doubts, Notes, and subjective texts into a cohesive `trail` (e.g., "From Zero to Hero in React").
- **FR_TRAIL_02:** Revision Topics: Implementing Spaced Repetition Logic. Users mark topics they learned. The system schedules `next_revision_at`.
- **FR_TRAIL_03:** Upon reviewing, users update their `confidence` score (1-5), and the system recalculates the next revision date asymptotically pushing it further into the future.

#### 4.13.3 Acceptance Criteria
- Given a student learns "Binary Search Trees", When they add it to their Revision Log with a confidence of 2 (Low), Then the system schedules the next revision for exactly 24 hours later.

---

## 5. Non-Functional Requirements (NFR)

### 5.1 Performance Criteria
- **NFR_PERF_01:** Initial Page Load Time (LCP) must be under 2.5 seconds on a standard 4G connection.
- **NFR_PERF_02:** Database queries involving highly relational lookups (like Doubts + Answers + Votes) must execute in under 200ms using proper indexing.
- **NFR_PERF_03:** The Search API leveraging embeddings must return results within 800ms to maintain illusion of immediacy.

### 5.2 Scalability & Reliability
- **NFR_SCAL_01:** The system must gracefully handle concurrent read operations (10,000+ daily active users) primarily via caching layers and stateless JWT authentications.
- **NFR_SCAL_02:** File storage for PDFs/Videos must use CDN distributions if local storage limits exceed threshold.

### 5.3 Security Standards
- **NFR_SEC_01:** Complete mitigation against SQL injection using Prisma ORM parameterized queries natively.
- **NFR_SEC_02:** XSS mitigation on all user-generated content (Forums, Doubts, Profiles) using sanitized React-Markdown and DOMpurify methods.
- **NFR_SEC_03:** API Rate Limiting applied to upload routes to prevent spam attacks or DDoS file flooding.

---

## 6. Accessibility (a11y) & UI Guidelines
### 6.1 Structural Accessibility
- All primary layouts must utilize proper semantic HTML5 tags (`<main>`, `<nav>`, `<article>`, `<aside>`).
- Forms must strictly utilize associated `<label>` elements linked via `htmlFor` matching input `id`s.
- Features like the Floating Notification Bell must include `aria-label="Notifications"` and `aria-expanded` attributes.

### 6.2 Visual and Technical UI Parameters
- **Styling Paradigm:** Tailwind CSS utilizing modern utility classes (e.g., using `text-theme-primary`, CSS variable injection).
- **Syntax Modernization:** Refactoring legacy Tailwind classes (e.g., standardizing hover states, replacing archaic syntax with modern arbitrary bracket notation only when absolutely necessary).
- **Focus Indicators:** Keyboard navigation strictly requires visible focus rings (`focus:ring-2`, `focus:outline-none`) on all interactive buttons, links, and poll options.

---

## 7. Database Architecture & Schema Deep-Dive
*Note: This strictly represents the instantiated MySQL models utilized by Prisma.*

### 7.1 Core Entities Breakdown
- **`users`:** The central hub. Linked practically to everything: activity logs, annotations, bookmarks, comments, cross refs, doubts, events, goals, groups, notes, polls.
- **`subjects`:** Academic skeleton containing `course_code`, `department`, `semester`, linking to notes, videos, and doubts inherently categorizing the ecosystem.

### 7.2 Relational Complexities
- **Doubt Ecosystem:**
  - `doubts` (One) to `doubt_answers` (Many).
  - `doubt_links` handles M:N self-relations connecting Doubts to other Doubts.
  - `trail_nodes` bridges `knowledge_trails` sequentially matching to `doubts`.
- **Note Processing Framework:**
  - `notes` links to M `note_chunks`.
  - `note_chunks` links to M `note_embeddings` (providing chunk granular AI mapping).

### 7.3 Indexing Strategy
- Explicit indexes placed on high-frequency lookup columns: `user_id`, `subject_id`, `author_id`, `created_by`.
- Unique composite constraints implemented strictly utilizing `@@unique([user_id, item_type, item_id])` for `bookmarks`, `poll_votes`, and `enrollments` strictly prohibiting duplicate actions cleanly at the DB layer without application code logic overhead.

---

## 8. API Strategy and Communication Layer
### 8.1 RESTful Architecture Standards
- All endpoints must be prefixed with `/api/v1/`.
- Standard HTTP verbs applied aggressively (`GET` for retrival, `POST` for creation, `PUT/PATCH` for updates, `DELETE` for removals).
- Status codes standard: `200/201` for success, `400` for bad input validation, `401/403` for auth errors, `404` for resource missing.

### 8.2 Critical Endpoint Examples
#### 8.2.1 Poll Implementation Flow
- `GET /api/polls` - Fetch active polls. Filter parameters allow parsing by `subject_id`.
- `POST /api/polls` - Create new poll. Transactional boundary must create the `polls` record AND the `poll_options` cascade array simultaneously.
- `POST /api/polls/[id]/vote` - Log user vote. Backend must handle the unique constraint error natively and return a 409 Conflict if modifying is disallowed.

#### 8.2.2 Live Activity External Flow
- `GET /api/external/college-updates` - Internal serverless function executing a lightweight DOM scrape using Cheerio or Puppeteer on *veltech.edu.in*, returning structured JSON. Heavily cached in Redis / next.js revalidate cache to prevent IP blocking from target server.

---

## 9. Next Steps and Deployment Phases
### Phase 1: Foundation Fixes
- Address all current React hooks violations (specifically `useEffect` conditional invocation in Doubts and Events pages).
- Resolve strict routing 404s associated with local document rendering for `/uploads/` PDF paths.
- Deploy structural accessibility (ARIA) implementations globally.

### Phase 2: Feature Expansion
- Execute Prisma schema migrations adding the massive influx of Profile custom fields (Scopus ID, Extracurriculars, etc.).
- Build the "Under Construction" global state wrapper to prepare for modular deploying.
- Roll out Polls API and Gamification reputation awarding triggers.

### Phase 3: Enhancements
- Deploy the semantic AI vector embedding pipeline for uploaded notes.
- Integrate realtime Vel Tech college updates via cron scraping script mapping to homepage.
- Modify the Floating Notification bell layout permanently decoupling from header.

---
*End of PRD*
