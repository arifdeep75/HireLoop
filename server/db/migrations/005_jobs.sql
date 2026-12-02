create table if not exists `job_categories` (
  `id` int unsigned not null auto_increment,
  `name` varchar(100) not null,
  `created_at` timestamp not null default current_timestamp,
  primary key (`id`),
  unique key `job_categories_name_uk` (`name`)
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_general_ci;

create table if not exists `jobs` (
  `id` int unsigned not null auto_increment,
  `company_id` int unsigned not null,
  `category_id` int unsigned not null,
  `title` varchar(200) not null,
  `description` text null,
  `location` varchar(160) null,
  `job_type` enum('full_time', 'part_time', 'contract', 'internship', 'freelance')
    not null default 'full_time',
  `experience_level` enum('entry', 'mid', 'senior', 'lead') null,
  `salary_min` int unsigned null,
  `salary_max` int unsigned null,
  `deadline` date null,
  `status` enum('published', 'closed') not null default 'published',
  `created_at` timestamp not null default current_timestamp,
  `updated_at` timestamp not null default current_timestamp on update current_timestamp,
  primary key (`id`),
  key `jobs_company_id_idx` (`company_id`),
  key `jobs_category_id_idx` (`category_id`),
  constraint `jobs_company_id_fk` foreign key (`company_id`) references `companies` (`id`) on delete cascade,
  constraint `jobs_category_id_fk` foreign key (`category_id`) references `job_categories` (`id`)
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_general_ci;

create table if not exists `job_skills` (
  `job_id` int unsigned not null,
  `skill_id` int unsigned not null,
  primary key (`job_id`, `skill_id`),
  key `job_skills_skill_id_idx` (`skill_id`),
  constraint `job_skills_job_id_fk` foreign key (`job_id`) references `jobs` (`id`) on delete cascade,
  constraint `job_skills_skill_id_fk` foreign key (`skill_id`) references `skills` (`id`) on delete cascade
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_general_ci;
