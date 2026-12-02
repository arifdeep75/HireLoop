create table if not exists `saved_jobs` (
  `seeker_id` int unsigned not null,
  `job_id` int unsigned not null,
  `saved_at` timestamp not null default current_timestamp,
  primary key (`seeker_id`, `job_id`),
  key `saved_jobs_job_id_idx` (`job_id`),
  constraint `saved_jobs_seeker_id_fk` foreign key (`seeker_id`) references `job_seekers` (`id`) on delete cascade,
  constraint `saved_jobs_job_id_fk` foreign key (`job_id`) references `jobs` (`id`) on delete cascade
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_general_ci;
