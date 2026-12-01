
import dotenv from 'dotenv';
import { betterAuth } from 'better-auth';
import db from './config/db.js';

dotenv.config();

const trustedOrigins = (process.env.TRUSTED_ORIGINS ?? '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

export const auth = betterAuth({
  appName: 'HireLoop',

  database: db,

  secret: process.env.BETTER_AUTH_SECRET,

  baseURL: process.env.BETTER_AUTH_URL,

  basePath: '/api/auth',

  trustedOrigins,

  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
  },
});
