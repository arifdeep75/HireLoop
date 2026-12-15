
// Single source of truth for which origins may call the API and Better Auth.
// Native apps send no Origin header; browsers do, so web previews need to be listed.

const isProduction = process.env.NODE_ENV === 'production';

const envOrigins = (process.env.TRUSTED_ORIGINS ?? '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const appScheme = 'hireloop';

const devOrigins = [
  'http://localhost:8081',
  'http://127.0.0.1:8081',
  'http://localhost:19006',
  'http://127.0.0.1:19006',
  'exp://',
  'exp://**',
  'exp://192.168.*.*:*/**',
];

// Better Auth accepts wildcard strings here, so keep the raw patterns.
export const trustedOrigins = [
  ...new Set([
    ...envOrigins,
    `${appScheme}://`,
    ...(isProduction ? [] : devOrigins),
  ]),
];

function isPrivateIpv4(hostname) {
  const parts = hostname.split('.');

  if (parts.length !== 4) {
    return false;
  }

  if (parts.some((part) => !/^\d{1,3}$/.test(part))) {
    return false;
  }

  const [a, b] = parts.map(Number);

  return (
    a === 10 ||
    a === 127 ||
    (a === 192 && b === 168) ||
    (a === 172 && b >= 16 && b <= 31)
  );
}

/**
 * Whether a browser Origin may receive CORS headers.
 * Null/undefined origin (native app, curl, server-to-server) is allowed.
 */
export function isOriginAllowed(origin) {
  if (!origin) {
    return true;
  }

  if (envOrigins.includes(origin) || origin === `${appScheme}://`) {
    return true;
  }

  if (isProduction) {
    return false;
  }

  try {
    const { protocol, hostname } = new URL(origin);

    if (protocol !== 'http:' && protocol !== 'https:') {
      return false;
    }

    return (
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname === '[::1]' ||
      isPrivateIpv4(hostname)
    );
  } catch {
    return false;
  }
}
