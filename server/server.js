
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import helmet from 'helmet';
import { toNodeHandler } from 'better-auth/node';

import db from './config/db.js';
import { isOriginAllowed } from './config/origins.js';
import { auth } from './auth.js';
import { requireAuth } from './middleware/auth.js';
import { apiLimiter, authLimiter } from './middleware/rate-limit.js';
import profileRouter from './routes/profile.js';
import skillsRouter from './routes/skills.js';
import companiesRouter from './routes/companies.js';
import adminRouter from './routes/admin.js';
import jobCategoriesRouter from './routes/job-categories.js';
import recruiterJobsRouter from './routes/recruiter-jobs.js';
import jobsRouter from './routes/jobs.js';
import savedJobsRouter from './routes/saved-jobs.js';
import applicationsRouter from './routes/applications.js';
import recruiterApplicationsRouter from './routes/recruiter-applications.js';
import notificationsRouter from './routes/notifications.js';
import subscriptionsRouter from './routes/subscriptions.js';
import { stripeWebhookHandler } from './middleware/stripe-webhook.js';
import { getMailStatus, verifyMailConnection } from './services/mailer.js';
import { HttpError } from './utils/http-error.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5001;

// Only trust X-Forwarded-For when the app actually runs behind a proxy.
if (process.env.TRUST_PROXY === 'true') {
  app.set('trust proxy', 1);
}

app.use(
  helmet({
    // This is a JSON API, so a browser content security policy adds no value.
    contentSecurityPolicy: false,
  })
);

app.use(
  cors({
    origin(origin, callback) {
      if (isOriginAllowed(origin)) {
        return callback(null, true);
      }

      return callback(new HttpError(403, 'Origin not allowed.'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Cookie', 'expo-origin'],
  })
);

// Brute-force protection for credential and OTP endpoints.
app.use(
  ['/api/auth/sign-in', '/api/auth/sign-up', '/api/auth/email-otp'],
  authLimiter
);

// Better Auth route — must be before express.json()
app.all('/api/auth/*splat', toNodeHandler(auth));

// Stripe signature verification needs the raw body — register before express.json().
app.post(
  '/api/subscriptions/webhook',
  express.raw({ type: 'application/json' }),
  stripeWebhookHandler
);

app.use(express.json({ limit: '100kb' }));

// General API rate limit (webhook and Better Auth are already handled above).
app.use('/api', apiLimiter);

app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'HireLoop API is running!',
  });
});

app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'HireLoop Backend is healthy!',
  });
});

app.get('/api/me', requireAuth, (req, res) => {
  res.json({
    success: true,
    user: req.user,
    session: {
      id: req.auth.session.id,
      expiresAt: req.auth.session.expiresAt,
    },
  });
});

app.use('/api/profile', profileRouter);
app.use('/api/skills', skillsRouter);
app.use('/api/companies', companiesRouter);
app.use('/api/admin', adminRouter);
app.use('/api/job-categories', jobCategoriesRouter);
app.use('/api/recruiter/jobs', recruiterJobsRouter);
app.use('/api/jobs', jobsRouter);
app.use('/api/saved-jobs', savedJobsRouter);
app.use('/api/applications', applicationsRouter);
app.use('/api/recruiter/applications', recruiterApplicationsRouter);
app.use('/api/notifications', notificationsRouter);
app.use('/api/subscriptions', subscriptionsRouter);

app.use((error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  let status =
    Number.isInteger(error.status) && error.status >= 400
      ? error.status
      : 500;
  let message = error instanceof HttpError ? error.message : null;

  // Translate body parser failures into safe, readable messages.
  if (error.type === 'entity.too.large') {
    status = 413;
    message = 'Request body is too large.';
  } else if (error.type === 'entity.parse.failed') {
    status = 400;
    message = 'Request body must be valid JSON.';
  }

  if (status >= 500 && !(error instanceof HttpError)) {
    console.error(error);
  }

  return res.status(status).json({
    success: false,
    message:
      message ??
      (status < 500 ? error.message : 'Internal server error.'),
  });
});

async function startServer() {
  try {
    const connection = await db.getConnection();
    console.log('MySQL database connected successfully!');
    connection.release();

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`HireLoop server running on port ${PORT}`);
    });

    const mail = getMailStatus();

    if (!mail.configured) {
      console.log(
        'Email delivery: not configured - OTP codes will print to this terminal.'
      );
      console.log(
        'Email delivery: set RESEND_API_KEY (or STMP_API_KEY) in server/.env to send real email.'
      );
    } else {
      const label =
        mail.provider === 'resend'
          ? `Resend API as ${mail.from}`
          : `SMTP via ${mail.host} as ${mail.user}`;

      console.log(`Email delivery: ${label}`);

      const result = await verifyMailConnection();

      if (result.ok) {
        console.log(
          `Email delivery: ${mail.provider} is ready.`
        );
      } else {
        console.error(
          `Email delivery: ${mail.provider} connection failed - ${result.error}`
        );
      }
    }
  } catch (error) {
    console.error('Database connection failed:', error.message);
  }
}

startServer();
