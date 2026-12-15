
import rateLimit from 'express-rate-limit';

const common = {
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests. Please try again later.',
  },
};

// Broad protection for every API route.
export const apiLimiter = rateLimit({
  ...common,
  windowMs: 15 * 60 * 1000,
  limit: 400,
});

// Stricter limit for credential and OTP endpoints (brute force protection).
export const authLimiter = rateLimit({
  ...common,
  windowMs: 15 * 60 * 1000,
  limit: 40,
  message: {
    success: false,
    message: 'Too many attempts. Please try again in a few minutes.',
  },
});
