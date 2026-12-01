-- Applied to the existing Better Auth user table in M1.
alter table `user` add column `role` text default 'seeker' not null;
