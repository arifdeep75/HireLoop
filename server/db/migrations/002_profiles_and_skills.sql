create table if not exists `job_seekers` (
  `id` int unsigned not null auto_increment,
  `user_id` varchar(36) not null,
  `cv_url` varchar(512) null,
  `headline` varchar(160) null,
  `bio` text null,
  `phone` varchar(32) null,
  `location` varchar(160) null,
  `created_at` timestamp not null default current_timestamp,
  `updated_at` timestamp not null default current_timestamp on update current_timestamp,
  primary key (`id`),
  unique key `job_seekers_user_id_uk` (`user_id`),
  constraint `job_seekers_user_id_fk` foreign key (`user_id`) references `user` (`id`) on delete cascade
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_general_ci;

create table if not exists `recruiters` (
  `id` int unsigned not null auto_increment,
  `user_id` varchar(36) not null,
  `created_at` timestamp not null default current_timestamp,
  `updated_at` timestamp not null default current_timestamp on update current_timestamp,
  primary key (`id`),
  unique key `recruiters_user_id_uk` (`user_id`),
  constraint `recruiters_user_id_fk` foreign key (`user_id`) references `user` (`id`) on delete cascade
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_general_ci;

create table if not exists `skills` (
  `id` int unsigned not null auto_increment,
  `name` varchar(100) not null,
  `created_at` timestamp not null default current_timestamp,
  primary key (`id`),
  unique key `skills_name_uk` (`name`)
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_general_ci;

create table if not exists `educations` (
  `id` int unsigned not null auto_increment,
  `seeker_id` int unsigned not null,
  `degree` varchar(160) not null,
  `institution` varchar(200) null,
  `field_of_study` varchar(160) null,
  `start_year` smallint unsigned null,
  `end_year` smallint unsigned null,
  `created_at` timestamp not null default current_timestamp,
  `updated_at` timestamp not null default current_timestamp on update current_timestamp,
  primary key (`id`),
  key `educations_seeker_id_idx` (`seeker_id`),
  constraint `educations_seeker_id_fk` foreign key (`seeker_id`) references `job_seekers` (`id`) on delete cascade
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_general_ci;

create table if not exists `experiences` (
  `id` int unsigned not null auto_increment,
  `seeker_id` int unsigned not null,
  `job_title` varchar(160) not null,
  `company_name` varchar(200) null,
  `location` varchar(160) null,
  `start_date` date null,
  `end_date` date null,
  `is_current` tinyint(1) not null default 0,
  `description` text null,
  `created_at` timestamp not null default current_timestamp,
  `updated_at` timestamp not null default current_timestamp on update current_timestamp,
  primary key (`id`),
  key `experiences_seeker_id_idx` (`seeker_id`),
  constraint `experiences_seeker_id_fk` foreign key (`seeker_id`) references `job_seekers` (`id`) on delete cascade
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_general_ci;

create table if not exists `seeker_skills` (
  `seeker_id` int unsigned not null,
  `skill_id` int unsigned not null,
  primary key (`seeker_id`, `skill_id`),
  key `seeker_skills_skill_id_idx` (`skill_id`),
  constraint `seeker_skills_seeker_id_fk` foreign key (`seeker_id`) references `job_seekers` (`id`) on delete cascade,
  constraint `seeker_skills_skill_id_fk` foreign key (`skill_id`) references `skills` (`id`) on delete cascade
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_general_ci;
