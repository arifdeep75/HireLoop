create table if not exists `applications` (
  `id` int unsigned not null auto_increment,
  `seeker_id` int unsigned not null,
  `job_id` int unsigned not null,
  `status` enum(
    'pending',
    'reviewed',
    'shortlisted',
    'interview',
    'offered',
    'hired',
    'rejected',
    'withdrawn'
  ) not null default 'pending',
  `created_at` timestamp not null default current_timestamp,
  `updated_at` timestamp not null default current_timestamp on update current_timestamp,
  primary key (`id`),
  unique key `applications_seeker_job_uk` (`seeker_id`, `job_id`),
  key `applications_job_id_idx` (`job_id`),
  key `applications_status_idx` (`status`),
  constraint `applications_seeker_id_fk` foreign key (`seeker_id`) references `job_seekers` (`id`) on delete cascade,
  constraint `applications_job_id_fk` foreign key (`job_id`) references `jobs` (`id`) on delete cascade
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_general_ci;

create table if not exists `application_status_history` (
  `id` int unsigned not null auto_increment,
  `application_id` int unsigned not null,
  `status` enum(
    'pending',
    'reviewed',
    'shortlisted',
    'interview',
    'offered',
    'hired',
    'rejected',
    'withdrawn'
  ) not null,
  `changed_at` timestamp not null default current_timestamp,
  primary key (`id`),
  key `application_status_history_application_id_idx` (`application_id`),
  constraint `application_status_history_application_id_fk` foreign key (`application_id`) references `applications` (`id`) on delete cascade
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_general_ci;
