# HireLoop — Database, Normalization ও DBMS Concepts

> এই ডকুমেন্টটা live database (MariaDB 10.11, `hireloop`) থেকে সরাসরি পড়া schema-র ভিত্তিতে লেখা।
> উদ্দেশ্য: প্রজেক্টের প্রতিটি table, column, key এবং কোন DBMS concept কোথায় ব্যবহার হয়েছে — এক এক করে ব্যাখ্যা।

---

## 0. এক নজরে ডাটাবেজ

| বিষয় | মান |
|---|---|
| DBMS | MariaDB 10.11 (XAMPP) |
| Database name | `hireloop` |
| Storage engine | InnoDB (transaction + foreign key + row-level lock support) |
| Charset / Collation | `utf8mb4` / `utf8mb4_general_ci` (বাংলা, ইমোজি, সব ইউনিকোড) |
| মোট table | 22 (4টি authentication + 18টি application) |
| মোট column (attribute) | 145 |
| মোট foreign key | 23 |
| Secondary index | 36 index column |
| View / Trigger / Stored procedure | নেই (ব্যবসায়িক লজিক application layer-এ) |
| Migration ফাইল | `001` – `011` + Better Auth-এর নিজস্ব migration |

**কেন দুই ভাগ?**
`user`, `session`, `account`, `verification` — এই ৪টি table Better Auth (authentication library) নিজে তৈরি করে। বাকি ১৮টি আমাদের ব্যবসায়িক ডোমেইন (job, application, payment ইত্যাদি)। দুটো আলাদা রাখলে library আপডেট হলেও আমাদের ডোমেইন table অক্ষত থাকে — এটাও এক ধরনের **separation of concerns**।

---

## 1. Table-by-table (এক এক করে)

### ক) Authentication layer (4 table)

#### 1. `user` — 8 column
| Column | Type | Constraint | ব্যাখ্যা |
|---|---|---|---|
| id | varchar(36) | **PK** | প্রতিটি user-এর unique id (UUID) |
| name | varchar(255) | NOT NULL | পূর্ণ নাম |
| email | varchar(255) | NOT NULL, **UNIQUE** | login identifier; একই email দুইবার নয় |
| emailVerified | tinyint(1) | NOT NULL | email verify হয়েছে কি না (0/1) |
| image | text | NULL | avatar URL (ভবিষ্যতে) |
| createdAt | timestamp(3) | DEFAULT current_timestamp | কখন তৈরি |
| updatedAt | timestamp(3) | NOT NULL | শেষ update |
| role | text | DEFAULT `'seeker'` | `seeker` / `recruiter` / `admin` |

> **Point:** এখানে শুধু *identity* আছে। seeker-এর CV বা recruiter-এর company এখানে নেই — সেগুলো আলাদা table-এ। এটাই normalization-এর মূল ধাপ।

#### 2. `session` — 8 column
`id` (PK), `expiresAt` (কখন expire), `token` (**UNIQUE**), `createdAt`, `updatedAt`, `ipAddress`, `userAgent`, `userId` (**FK → user.id, ON DELETE CASCADE**)

Login করলে একটি session row তৈরি হয়। token দিয়েই পরের request-গুলো চেনা হয়। User delete হলে তার সব session **CASCADE**-এ মুছে যায়।

#### 3. `account` — 13 column
`id` (PK), `accountId`, `providerId`, `userId` (FK → user, CASCADE), `accessToken`, `refreshToken`, `idToken`, `accessTokenExpiresAt`, `refreshTokenExpiresAt`, `scope`, `password`, `createdAt`, `updatedAt`

এখানে password **hash** আকারে থাকে (`providerId = 'credential'`)। Google login যোগ করলে একই user-এর জন্য আরেকটি `account` row হবে — password আর OAuth আলাদা রাখার জায়গা।

#### 4. `verification` — 6 column
`id` (PK), `identifier` (indexed), `value`, `expiresAt`, `createdAt`, `updatedAt`

Email OTP / password reset-এর কোড এখানে সাময়িকভাবে থাকে। OTP **hashed** অবস্থায় save হয়, নির্দিষ্ট সময় পরে expire হয় (600 সেকেন্ড)।

---

### খ) Identity profile (3 table)

#### 5. `job_seekers` — 9 column
`id` (PK), `user_id` (**UNIQUE**, FK → user, CASCADE), `cv_url`, `headline`, `bio`, `phone`, `location`, `created_at`, `updated_at`

`user_id`-তে UNIQUE আছে, তাই **এক user = সর্বোচ্চ এক seeker profile** → এটা বাস্তবে **1:1 relationship**।

#### 6. `recruiters` — 4 column
`id` (PK), `user_id` (UNIQUE, FK → user, CASCADE), `created_at`, `updated_at`

recruiter-এর নিজস্ব তথ্য কম, কারণ আসল তথ্য `companies`-এ থাকে।

#### 7. `companies` — 6 column
`id` (PK), `recruiter_id` (**UNIQUE**, FK → recruiters, CASCADE), `name`, `approval_status` enum(`pending`,`approved`,`rejected`), `created_at`, `updated_at`

**1:1** — একজন recruiter একটি company-র দায়িত্বে। `approval_status` দিয়ে admin নিয়ন্ত্রণ করে কোন company-র job public হবে।

> `admin` role-এর কোনো আলাদা profile table নেই — কারণ admin-এর business data লাগে না, শুধু `user.role = 'admin'`।

---

### গ) Job domain (8 table)

#### 8. `job_categories` — 3 column
`id` (PK), `name` (**UNIQUE**), `created_at` — যেমন IT, Design, Sales (এখন 14টি row)

#### 9. `skills` — 3 column
`id` (PK), `name` (**UNIQUE**), `created_at` — JavaScript, React, SQL ইত্যাদি (এখন 20টি row)

#### 10. `jobs` — 14 column
| Column | Type | Constraint |
|---|---|---|
| id | int unsigned | **PK**, AUTO_INCREMENT |
| company_id | int unsigned | FK → companies.id, **CASCADE** |
| category_id | int unsigned | FK → job_categories.id, **RESTRICT** |
| title | varchar(200) | NOT NULL |
| description | text | NULL |
| location | varchar(160) | NULL |
| job_type | enum | `full_time`,`part_time`,`contract`,`internship`,`freelance` |
| experience_level | enum | `entry`,`mid`,`senior`,`lead` |
| salary_min / salary_max | int unsigned | NULL |
| deadline | date | NULL |
| status | enum | `published`,`closed` (default `published`) |
| created_at / updated_at | timestamp | auto |

**দুটো গুরুত্বপূর্ণ সিদ্ধান্ত:**
- `company_id` → CASCADE: company মুছে গেলে তার job-ও যায়, কারণ job company ছাড়া অর্থহীন।
- `category_id` → RESTRICT: যে category-তে job আছে, সেই category delete করা যাবে না — ভুল ডেটা প্রতিরোধ।

#### 11. `job_skills` — 2 column (junction / bridge table)
`job_id` + `skill_id` — **composite PRIMARY KEY**, দুটোই FK (CASCADE)

একটি job-এ অনেক skill, একটি skill অনেক job-এ → **M:N**। এর সমাধান একটি bridge table, যার composite PK একই job-এ একই skill দুইবার ঢুকতে দেয় না।

#### 12. `seeker_skills` — 2 column
`seeker_id` + `skill_id` — composite **PK**, দুটোই FK (CASCADE) → seeker ↔ skill **M:N**

#### 13. `educations` — 9 column
`id` (PK), `seeker_id` (FK → job_seekers, CASCADE), `degree`, `institution`, `field_of_study`, `start_year` smallint, `end_year` smallint, `created_at`, `updated_at`

একজন seeker-এর একাধিক education থাকতে পারে → **1:N**। এগুলো comma দিয়ে এক column-এ না রেখে আলাদা row রাখা হয়েছে (1NF)।

#### 14. `experiences` — 11 column
`id` (PK), `seeker_id` (FK), `job_title`, `company_name`, `location`, `start_date` date, `end_date` date, `is_current` tinyint(1), `description` text, `created_at`, `updated_at`

**1:N**। `is_current = 1` মানে এখনো কাজ করছে, তাই `end_date` খালি থাকতে পারে।

#### 15. `saved_jobs` — 3 column
`seeker_id` + `job_id` — **composite PK**, `saved_at` timestamp, দুটো FK (CASCADE) → seeker ↔ job **M:N** (bookmark)

#### 16. `applications` — 6 column
`id` (PK), `seeker_id` (FK → job_seekers, CASCADE), `job_id` (FK → jobs, CASCADE), `status` enum(`pending`,`reviewed`,`shortlisted`,`interview`,`offered`,`hired`,`rejected`,`withdrawn`), `created_at`, `updated_at`
**UNIQUE (seeker_id, job_id)** → একই job-এ দুইবার apply করা যাবে না (business rule ডাটাবেজেই enforce)
বাড়তি index: `job_id`, `status`

> এখানে UNIQUE constraint-ই race condition ঠেকায়: দুইটা request একসাথে এলে ডাটাবেজ দ্বিতীয়টাকে reject করবে।

#### 17. `application_status_history` — 4 column
`id` (PK), `application_id` (FK → applications, CASCADE), `status` enum (same 8), `changed_at` timestamp

**1:N audit trail** — application-এর প্রতিটি status পরিবর্তনের ইতিহাস। বর্তমান status `applications.status`-এ, পুরনো statusগুলো এখানে। এটাই **temporal / historical data** রাখার পরিচ্ছন্ন উপায়।

---

### ঘ) Communication & Admin (2 table)

#### 18. `notifications` — 5 column
`id` (PK), `user_id` (FK → user, CASCADE), `message` varchar(500), `is_read` tinyint(1), `created_at`
**Composite index `(user_id, is_read)`** — "এই user-এর unread notification" query-টা দ্রুত হওয়ার জন্য।

#### 19. `admin_logs` — 4 column
`id` (PK), `admin_id` (FK → user, CASCADE), `action` varchar(500), `created_at`
Index: `admin_id`, `created_at` — কে কী করল, কখন করল।

> এখানে `admin_id` → `user.id` (job_seekers/recruiters নয়), কারণ admin-এর জন্য আলাদা profile table নেই।

---

### ঙ) Billing (3 table)

#### 20. `subscription_plans` — 8 column
`id` (PK), `name`, `target_role` enum(`seeker`,`recruiter`), `price_cents` int, `currency` char(3), `billing_interval` enum(`month`,`year`), `is_active` tinyint(1), `created_at`
**UNIQUE (target_role, name)** — একই role-এর মধ্যে plan-এর নাম unique
Composite index `(target_role, is_active)` — "active plan list" query-র জন্য

**কেন `price_cents`?** float-এ টাকা রাখলে rounding error হয়; integer cents-এ রাখলে exact হিসাব হয়।

#### 21. `subscriptions` — 10 column
`id` (PK), `user_id` (FK → user, CASCADE), `plan_id` (FK → subscription_plans, **RESTRICT**), `status` enum(`active`,`past_due`,`canceled`,`expired`,`incomplete`), `stripe_subscription_id`, `stripe_customer_id`, `current_period_start`, `current_period_end`, `created_at`, `updated_at`

- `plan_id` → RESTRICT: যে plan-এ active subscription আছে সেটি delete করা যাবে না।
- Stripe-এর id রাখা হয়েছে যাতে payment gateway-এর সাথে sync করা যায়।

#### 22. `payments` — 7 column
`id` (PK), `subscription_id` (FK → subscriptions, CASCADE), `stripe_ref` (**UNIQUE**), `amount_cents`, `currency` char(3), `status` enum(`pending`,`paid`,`failed`,`refunded`), `created_at`

**1:N** — এক subscription-এ অনেক payment (মাসিক renewal)। `stripe_ref` UNIQUE থাকায় একই Stripe payment দুইবার record হবে না — **idempotency**।

---

## 2. Normalization — কীভাবে হয়েছে

### 1NF (atomic value, কোনো multi-valued attribute নেই)
❌ ভুল ডিজাইন:
```
jobs(id, title, skills = "React, Node, SQL")
```
✅ আমাদের ডিজাইন: `job_skills(job_id, skill_id)` — প্রতিটি skill আলাদা atomic row।

একইভাবে education/experience comma-লিস্ট না করে আলাদা row।

### 2NF (composite key-র আংশিক নির্ভরতা নেই)
`saved_jobs(seeker_id, job_id, saved_at)` — PK দুটো column মিলে; বাকি `saved_at` পুরো key-র উপর নির্ভর করে, কোনো একটি column-এর উপর নয়। `job_skills`, `seeker_skills`-ও একই।

### 3NF (transitive dependency নেই)
❌ ভুল: `applications(id, seeker_id, job_id, job_title, company_name, company_approval)` → job-এর তথ্য job-এর id-র মাধ্যমে নির্ভর করে, অর্থাৎ transitive dependency; job title বদলালে সব application row update করতে হতো (update anomaly)।
✅ আমাদের: `applications`-এ শুধু `job_id`; title/company JOIN করে আনা হয়।

আরও উদাহরণ:
- `jobs`-এ company-র নাম নেই, শুধু `company_id` → নাম বদলালে এক জায়গায় বদলায়।
- `user`-এ CV নেই, `job_seekers`-এ আছে → auth আর profile আলাদা।
- `subscriptions`-এ plan-এর দাম নেই, `subscription_plans`-এ আছে → একই দাম বারবার store হয় না।

### BCNF
সব determinant candidate key: `user.email`, `job_seekers.user_id`, `companies.recruiter_id`, `subscription_plans(target_role, name)`, `applications(seeker_id, job_id)` — সবই UNIQUE/PK, তাই BCNF-ও সন্তুষ্ট।

### একটা সৎ trade-off (madam জিজ্ঞেস করতে পারেন)
`subscriptions` plan-এর দাম store করে না, তাই পরে plan-এর দাম বদলালে পুরনো invoice-এর দামও বদলে যাবে। বাস্তব billing system-এ invoice-এ দামের *snapshot* রাখা হয়। এটা জেনে রাখা ভালো — normalization আর historical accuracy-র মধ্যে ভারসাম্য।

---

## 3. DBMS Concepts — কোথায় কী ব্যবহার হয়েছে

| # | Concept | প্রজেক্টে কোথায় |
|---|---|---|
| 1 | DBMS vs file system | একটাই সত্যের উৎস; একাধিক user একসাথে নিরাপদে পড়তে/লিখতে পারে |
| 2 | Relational model (relation = table) | 22 relation, 145 attribute |
| 3 | Domain constraint | প্রতিটি column-এর type + `ENUM` (status, job_type, role) |
| 4 | Super key / candidate key | `email`, `token`, `user_id` (profile), `stripe_ref` |
| 5 | Primary key | 20 table-এ surrogate `id` (int auto-increment বা UUID) |
| 6 | Alternate key | যেসব UNIQUE কিন্তু PK নয় (email, token, user_id) |
| 7 | Composite key | `saved_jobs`, `job_skills`, `seeker_skills` |
| 8 | Foreign key + referential integrity | 23টি FK |
| 9 | ON DELETE CASCADE | user delete → session/account/profile/notification/subscription মুছে যায় |
| 10 | ON DELETE RESTRICT | category delete আটকায় যদি job থাকে; plan delete আটকায় যদি subscription থাকে |
| 11 | Entity integrity | PK কখনো NULL নয় |
| 12 | UNIQUE constraint (business rule) | একই job-এ দুইবার apply নয়; এক recruiter-এর এক company |
| 13 | 1NF / 2NF / 3NF / BCNF | উপরের section 2 |
| 14 | 1:1 relationship | user ↔ job_seekers, user ↔ recruiters, recruiter ↔ companies |
| 15 | 1:N relationship | company → jobs, job → applications, application → status_history, subscription → payments |
| 16 | M:N relationship | job ↔ skills, seeker ↔ skills, seeker ↔ saved jobs (bridge table দিয়ে) |
| 17 | Clustered index | InnoDB-তে PK-ই clustered index, অর্থাৎ row গুলো PK-এর order-এ সাজানো থাকে |
| 18 | Secondary index | FK column-গুলোতে index, `status`, `created_at`, `(user_id, is_read)`, `(target_role, is_active)` |
| 19 | Transaction + ACID | apply করা = `applications` + `application_status_history` একসাথে; একটাই fail হলে ROLLBACK |
| 20 | Concurrency control | InnoDB row lock + UNIQUE key দিয়ে double-apply ঠেকানো |
| 21 | Connection pooling | `mysql2` pool, সর্বোচ্চ 10 connection, বাড়তি request queue-তে |
| 22 | Prepared statement | সব query `?` placeholder দিয়ে → SQL injection প্রতিরোধ |
| 23 | Join | application list-এ applications ⋈ jobs ⋈ companies ⋈ categories ⋈ job_seekers |
| 24 | Aggregation | admin stats-এ `COUNT`, plan/apply সংখ্যা |
| 25 | Pagination | job search-এ `LIMIT` + `OFFSET`, সাথে মোট পেজের জন্য `COUNT` |
| 26 | Subquery / EXISTS | "এই job-এ apply করেছি কি না" দ্রুত জানতে |
| 27 | Audit column | `created_at` DEFAULT, `updated_at` ON UPDATE |
| 28 | Historical table | `application_status_history`, `admin_logs` |
| 29 | Logical delete | job delete না করে `status = 'closed'` |
| 30 | Charset/collation | utf8mb4 — বাংলা নাম, ইমোজি নিরাপদে save |
| 31 | Storage engine | InnoDB — transaction, FK, crash recovery |
| 32 | Schema migration | `001`–`011` ফাইল, ক্রম অনুযায়ী চালানো হয় — version control-এর মতো |
| 33 | Data independence | index যোগ/বাদ দিলেও app code বদলাতে হয় না |
| 34 | DB security | DB শুধু backend থেকে access করা যায়; `.env`-এ credential; password ও OTP hashed |
| 35 | ER modeling | entity + relationship + cardinality; crow's-foot ER diagram আছে (`docs/ER-Diagram.pdf`) |

### যেগুলো ইচ্ছাকৃতভাবে ব্যবহার করিনি
- **View** — query সহজ করতে পারত, কিন্তু logic service layer-এ রাখলে debug/test সহজ হয়।
- **Trigger** — cascade-এর বাইরে implicit behavior (যেমন notification তৈরি) trigger-এ করলে লুকানো side effect হয়; আমরা service layer-এ explicit রাখি।
- **Stored procedure** — ছোট প্রজেক্টে version control + testing কঠিন হয়ে যায়।
- **FULLTEXT index** — job search এখন `LIKE`-ভিত্তিক; বড় ডেটাসেটে FULLTEXT বা external search engine লাগবে।

---

## 4. ২৩টি Foreign Key (relationship map)

| # | Child column | Parent | Delete rule | Cardinality |
|---|---|---|---|---|
| 1 | session.userId | user.id | CASCADE | 1:N |
| 2 | account.userId | user.id | CASCADE | 1:N |
| 3 | job_seekers.user_id | user.id | CASCADE | 1:1 (unique) |
| 4 | recruiters.user_id | user.id | CASCADE | 1:1 (unique) |
| 5 | companies.recruiter_id | recruiters.id | CASCADE | 1:1 (unique) |
| 6 | jobs.company_id | companies.id | CASCADE | 1:N |
| 7 | jobs.category_id | job_categories.id | RESTRICT | 1:N |
| 8 | job_skills.job_id | jobs.id | CASCADE | M:N |
| 9 | job_skills.skill_id | skills.id | CASCADE | M:N |
| 10 | seeker_skills.seeker_id | job_seekers.id | CASCADE | M:N |
| 11 | seeker_skills.skill_id | skills.id | CASCADE | M:N |
| 12 | educations.seeker_id | job_seekers.id | CASCADE | 1:N |
| 13 | experiences.seeker_id | job_seekers.id | CASCADE | 1:N |
| 14 | saved_jobs.seeker_id | job_seekers.id | CASCADE | M:N |
| 15 | saved_jobs.job_id | jobs.id | CASCADE | M:N |
| 16 | applications.seeker_id | job_seekers.id | CASCADE | 1:N |
| 17 | applications.job_id | jobs.id | CASCADE | 1:N |
| 18 | application_status_history.application_id | applications.id | CASCADE | 1:N |
| 19 | notifications.user_id | user.id | CASCADE | 1:N |
| 20 | admin_logs.admin_id | user.id | CASCADE | 1:N |
| 21 | subscriptions.user_id | user.id | CASCADE | 1:N |
| 22 | subscriptions.plan_id | subscription_plans.id | RESTRICT | 1:N |
| 23 | payments.subscription_id | subscriptions.id | CASCADE | 1:N |

---

## 5. বর্তমান ডেটা (snapshot)

| Table | Row |
|---|---|
| user | 3 |
| job_seekers | 1 |
| recruiters | 1 |
| applications | 1 |
| notifications | 1 |
| admin_logs | 4 |
| skills | 20 |
| job_categories | 14 |
| subscription_plans | 4 |
| session / account / verification | 1 / 3 / 1 |
| বাকি table | 0 (খালি) |

---

## 6. Madam যেসব প্রশ্ন করতে পারেন — সংক্ষিপ্ত উত্তর

1. **Normalization কেন দরকার?**
   → ডেটা duplication কমানো, update/insert/delete anomaly এড়ানো, consistency রাখা।

2. **এখানে 3NF কোথায় দেখাবো?**
   → `applications`-এ job title নেই, `jobs`-এ company name নেই, `user`-এ CV নেই — প্রতিটি non-key attribute শুধু নিজের entity-র উপর নির্ভর করে।

3. **Composite key কেন?**
   → M:N relation-এ একই জোড়া দুইবার ঢুকতে না দিতে; PK হিসেবে দুটো FK মিলেই unique।

4. **CASCADE আর RESTRICT-এর পার্থক্য?**
   → CASCADE: parent মুছলে child-ও যায় (session, application)। RESTRICT: child থাকলে parent delete আটকায় (category, plan) — ভুল ডেটা প্রতিরোধ।

5. **Transaction কোথায়?**
   → Application submit করা: `applications` + `application_status_history` একসাথে insert; job create + `job_skills` insert। একটাই fail হলে দুটোই rollback — ACID-এর Atomicity।

6. **Index কী কাজে লাগে?**
   → WHERE/JOIN/ORDER-এ দ্রুত খোঁজা। PK clustered, FK-গুলো secondary index, notification-এ composite index `(user_id, is_read)`।

7. **SQL injection কীভাবে ঠেকানো হয়েছে?**
   → সব query parameterized (`?`), user input সরাসরি string-এ বসানো হয় না।

8. **কেন 22 table?**
   → 4 auth + 3 identity + 8 job domain + 2 communication/admin + 3 billing + 2 reference (categories, skills)।

---

## 7. সহায়ক ফাইল

- `docs/ER-Diagram.pdf` — 22 table, 23 FK-এর crow's-foot ER diagram
- `docs/Schema-Guide.pdf` — প্রতিটি table-এর column ধরে ধরে বাংলা ব্যাখ্যা
- `server/db/schema.sql` + `server/db/migrations/001–011` — actual DDL
