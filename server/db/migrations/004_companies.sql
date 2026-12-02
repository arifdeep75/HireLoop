create table if not exists `companies` (
  `id` int unsigned not null auto_increment,
  `recruiter_id` int unsigned not null,
  `name` varchar(200) not null,
  `approval_status` enum('pending', 'approved', 'rejected') not null default 'pending',
  `created_at` timestamp not null default current_timestamp,
  `updated_at` timestamp not null default current_timestamp on update current_timestamp,
  primary key (`id`),
  unique key `companies_recruiter_id_uk` (`recruiter_id`),
  constraint `companies_recruiter_id_fk` foreign key (`recruiter_id`) references `recruiters` (`id`) on delete cascade
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_general_ci;
