
import { APIError } from 'better-auth/api';
import { expo } from '@better-auth/expo';
import { betterAuth } from 'better-auth';
import { emailOTP } from 'better-auth/plugins';

import db from './config/db.js';
import { PUBLIC_ROLES, ROLES } from './constants/roles.js';
import { sendOtpEmail } from './services/mailer.js';
import {
  PERSON_NAME_MAX_LENGTH,
  PERSON_NAME_MIN_LENGTH,
  isValidPersonName,
  normalizePersonName,
} from './utils/person-name.js';
import dotenv from 'dotenv';

dotenv.config();

const appScheme = 'hireloop';
const isProduction = process.env.NODE_ENV === 'production';

const envOrigins = (process.env.TRUSTED_ORIGINS ?? '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const trustedOrigins = [
  ...new Set([
    ...envOrigins,
    `${appScheme}://`,
    ...(isProduction
      ? []
      : [
          'http://localhost:8081',
          'http://localhost:19006',
          'exp://',
          'exp://**',
          'exp://192.168.*.*:*/**',
        ]),
  ]),
];

function readPersonName(value) {
  const name = normalizePersonName(value);

  if (!name || name.length < PERSON_NAME_MIN_LENGTH) {
    throw new APIError('BAD_REQUEST', {
      message: `Name must be at least ${PERSON_NAME_MIN_LENGTH} characters.`,
    });
  }

  if (name.length > PERSON_NAME_MAX_LENGTH) {
    throw new APIError('BAD_REQUEST', {
      message: `Name must be ${PERSON_NAME_MAX_LENGTH} characters or fewer.`,
    });
  }

  if (!isValidPersonName(name)) {
    throw new APIError('BAD_REQUEST', {
      message:
        'Name can only contain letters, spaces, hyphens, apostrophes and periods.',
    });
  }

  return name;
}

export const auth = betterAuth({
  appName: 'HireLoop',

  database: db,

  secret: process.env.BETTER_AUTH_SECRET,

  baseURL: process.env.BETTER_AUTH_URL,

  basePath: '/api/auth',

  trustedOrigins,

  plugins: [
    expo(),
    emailOTP({
      overrideDefaultEmailVerification: true,
      expiresIn: Number(process.env.EMAIL_OTP_EXPIRES_IN_SECONDS || 600),
      allowedAttempts: 5,
      storeOTP: 'hashed',
      async sendVerificationOTP({ email, otp, type }) {
        try {
          await sendOtpEmail({ email, otp, type });
        } catch (error) {
          console.error(
            `Failed to send ${type} OTP to ${email}: ${error.message}`
          );

          if (type === 'forget-password' || type === 'sign-in') {
            throw error;
          }
        }
      },
    }),
  ],

  user: {
    additionalFields: {
      role: {
        type: 'string',
        required: true,
        defaultValue: ROLES.SEEKER,
        input: true,
      },
    },
  },

  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const role = user.role ?? ROLES.SEEKER;
          const name = readPersonName(user.name);

          if (!PUBLIC_ROLES.includes(role)) {
            throw new APIError('BAD_REQUEST', {
              message: 'Invalid account role.',
            });
          }

          return { data: { ...user, name, role } };
        },
      },
      update: {
        before: async (user) => {
          if ('role' in user) {
            throw new APIError('BAD_REQUEST', {
              message: 'Role cannot be changed from this endpoint.',
            });
          }

          if ('name' in user) {
            return { data: { ...user, name: readPersonName(user.name) } };
          }
        },
      },
    },
  },

  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
  },

  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
  },
});
