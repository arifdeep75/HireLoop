# HireLoop

A job marketplace mobile app: job seekers find and apply for jobs, recruiters post jobs and manage applicants, and admins keep the platform clean — all in one loop.

Built with **React Native (Expo SDK 58)**, **Express**, **Better Auth** and **MariaDB**.

## Features

### Job seeker
- Public home page with job search and category browsing (no login needed to look around)
- Profile with headline, bio, location, education, experience and skills
- Browse, filter and save jobs; apply with one tap
- Track applications and their status history
- Email verification (OTP), password reset
- Subscription plans (Stripe hosted checkout)

### Recruiter
- Recruiter + company profile (company needs admin approval before its jobs go public)
- Create, edit, close and delete job posts with required skills
- Review applicants and move them through hiring statuses
- In-app notifications
- Subscription plans (Stripe hosted checkout)

### Admin
- Dashboard statistics
- Approve or reject companies
- User management (delete user, which also cancels their subscription)
- Activity log of every admin action

## Tech stack

| Layer | Technology |
|---|---|
| Mobile app | React Native 0.88, Expo SDK 58, React Navigation |
| Backend | Node.js, Express 5 |
| Authentication | Better Auth 1.7 (email/password + email OTP) |
| Database | MariaDB 10.11 (InnoDB, utf8mb4) |
| Payments | Stripe hosted Checkout + webhooks |
| Email | Resend API (SMTP fallback) |

## Database

22 tables (4 Better Auth + 18 application), 145 columns, 23 foreign keys, fully normalised to 3NF/BCNF.

- `docs/ER-Diagram.pdf` — entity relationship diagram
- `docs/Schema-Guide.pdf` — table-by-table reference
- `docs/DBMS-Explanation.md` — normalisation and DBMS concepts used
- `server/db/schema.sql` + `server/db/migrations/001`–`011` — actual DDL

## Project structure

```
src/                  Expo app
  screens/            screens (auth, dashboards, jobs, profile, admin, plans)
  components/         shared UI
  context/            auth context
  lib/                API client and auth client
  navigation/         role-based navigator
server/               Express API
  routes/             REST endpoints
  services/           database queries and business logic
  middleware/         auth, role guards, webhook signature
  db/                 schema, migrations, seeds
docs/                 ER diagram, schema guide, DBMS notes
```

## Running locally

### 1. Backend

```bash
cd server
npm install
cp .env.example .env        # fill in DB credentials and secrets
npm run db:migrate:app      # apply application-table migrations
npm start                   # http://localhost:5001
```

### 2. Mobile app

```bash
npm install
cp .env.example .env.local  # set EXPO_PUBLIC_API_URL
npm start
```

`EXPO_PUBLIC_API_URL` should point to the backend:

| Target | Value |
|---|---|
| Android emulator | `http://10.0.2.2:5001` |
| iOS simulator / web | `http://localhost:5001` |
| Physical device | `http://<YOUR_PC_LAN_IP>:5001` |

### 3. Optional tools

```bash
npm run lint                 # ESLint (Expo config)
npm run web                  # run the app in a browser
cd server && npm run mail:check   # verify email delivery
```

## Environment variables

Every variable name and purpose is documented in `.env.example` (kept locally, not committed — environment files are ignored on purpose, so secrets never reach the repository).

## Notes

- The mobile app never talks to MariaDB directly; all database access goes through the backend.
- Passwords and email OTPs are stored hashed.
- This project was built as an academic full-stack project and is under active development.
