create table if not exists `notifications` (
  `id` int unsigned not null auto_increment,
  `user_id` varchar(36) not null,
  `message` varchar(500) not null,
  `is_read` tinyint(1) not null default 0,
  `created_at` timestamp not null default current_timestamp,
  primary key (`id`),
  key `notifications_user_id_idx` (`user_id`),
  key `notifications_user_read_idx` (`user_id`, `is_read`),
  constraint `notifications_user_id_fk` foreign key (`user_id`) references `user` (`id`) on delete cascade
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_general_ci;
