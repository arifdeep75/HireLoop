create table if not exists `subscription_plans` (
  `id` int unsigned not null auto_increment,
  `name` varchar(100) not null,
  `target_role` enum('seeker', 'recruiter') not null,
  `price_cents` int unsigned not null default 0,
  `currency` char(3) not null default 'USD',
  `billing_interval` enum('month', 'year') not null default 'month',
  `is_active` tinyint(1) not null default 1,
  `created_at` timestamp not null default current_timestamp,
  primary key (`id`),
  unique key `subscription_plans_role_name_uk` (`target_role`, `name`),
  key `subscription_plans_role_active_idx` (`target_role`, `is_active`)
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_general_ci;

create table if not exists `subscriptions` (
  `id` int unsigned not null auto_increment,
  `user_id` varchar(36) not null,
  `plan_id` int unsigned not null,
  `status` enum('active', 'past_due', 'canceled', 'expired', 'incomplete') not null default 'active',
  `stripe_subscription_id` varchar(255) null,
  `stripe_customer_id` varchar(255) null,
  `current_period_start` datetime null,
  `current_period_end` datetime null,
  `created_at` timestamp not null default current_timestamp,
  `updated_at` timestamp not null default current_timestamp on update current_timestamp,
  primary key (`id`),
  key `subscriptions_user_id_idx` (`user_id`),
  key `subscriptions_plan_id_idx` (`plan_id`),
  key `subscriptions_stripe_id_idx` (`stripe_subscription_id`),
  constraint `subscriptions_user_id_fk` foreign key (`user_id`) references `user` (`id`) on delete cascade,
  constraint `subscriptions_plan_id_fk` foreign key (`plan_id`) references `subscription_plans` (`id`)
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_general_ci;

create table if not exists `payments` (
  `id` int unsigned not null auto_increment,
  `subscription_id` int unsigned not null,
  `stripe_ref` varchar(255) not null,
  `amount_cents` int unsigned not null default 0,
  `currency` char(3) not null default 'USD',
  `status` enum('pending', 'paid', 'failed', 'refunded') not null default 'paid',
  `created_at` timestamp not null default current_timestamp,
  primary key (`id`),
  unique key `payments_stripe_ref_uk` (`stripe_ref`),
  key `payments_subscription_id_idx` (`subscription_id`),
  constraint `payments_subscription_id_fk` foreign key (`subscription_id`) references `subscriptions` (`id`) on delete cascade
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_general_ci;

insert ignore into `subscription_plans`
  (`name`, `target_role`, `price_cents`, `currency`, `billing_interval`)
values
  ('Free', 'seeker', 0, 'USD', 'month'),
  ('Plus', 'seeker', 499, 'USD', 'month'),
  ('Free', 'recruiter', 0, 'USD', 'month'),
  ('Pro', 'recruiter', 1999, 'USD', 'month');
