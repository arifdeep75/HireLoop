-- Applied to the existing Better Auth user table in M1.
alter table `user` add column if not exists `role` text default 'seeker' not null;
