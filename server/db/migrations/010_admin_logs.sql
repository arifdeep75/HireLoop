create table if not exists `admin_logs` (
  `id` int unsigned not null auto_increment,
  `admin_id` varchar(36) not null,
  `action` varchar(500) not null,
  `created_at` timestamp not null default current_timestamp,
  primary key (`id`),
  key `admin_logs_admin_id_idx` (`admin_id`),
  key `admin_logs_created_at_idx` (`created_at`),
  constraint `admin_logs_admin_id_fk` foreign key (`admin_id`) references `user` (`id`) on delete cascade
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_general_ci;
