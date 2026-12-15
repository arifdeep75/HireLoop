
// Repeatable, read-only security checks for the running API.
// Usage: npm run security:check  (optional API_URL=http://host:port)

const baseUrl = (
  process.env.API_URL ?? 'http://localhost:5001'
).replace(/\/+$/, '');

const results = [];

function record(name, passed, detail) {
  results.push({ name, passed, detail });
  const label = passed ? 'PASS' : 'FAIL';
  console.log(`${label}  ${name}${detail ? ` — ${detail}` : ''}`);
}

async function request(path, options = {}) {
  return fetch(`${baseUrl}${path}`, options);
}

async function checkHealthHeaders() {
  const response = await request('/api/health');
  const headers = response.headers;

  record('health endpoint responds', response.status === 200, `status ${response.status}`);
  record(
    'x-powered-by is hidden',
    !headers.has('x-powered-by'),
    headers.get('x-powered-by') ?? 'header absent'
  );
  record(
    'x-content-type-options: nosniff',
    headers.get('x-content-type-options') === 'nosniff',
    headers.get('x-content-type-options') ?? 'missing'
  );
  record(
    'x-frame-options is set',
    Boolean(headers.get('x-frame-options')),
    headers.get('x-frame-options') ?? 'missing'
  );
}

async function checkCors() {
  const allowed = await request('/api/health', {
    headers: { origin: 'http://localhost:8081' },
  });
  record(
    'allowed origin gets CORS headers',
    allowed.headers.get('access-control-allow-origin') ===
      'http://localhost:8081',
    allowed.headers.get('access-control-allow-origin') ?? 'missing'
  );

  const blocked = await request('/api/health', {
    headers: { origin: 'https://evil.example' },
  });
  record(
    'unknown origin is rejected',
    blocked.status === 403 ||
      !blocked.headers.get('access-control-allow-origin'),
    `status ${blocked.status}`
  );
}

async function checkAuthGuard() {
  for (const path of ['/api/applications', '/api/saved-jobs', '/api/admin/stats']) {
    const response = await request(path);
    record(
      `unauthenticated ${path} returns 401`,
      response.status === 401,
      `status ${response.status}`
    );
  }
}

async function checkBodyLimits() {
  const big = JSON.stringify({ jobId: 1, padding: 'x'.repeat(200 * 1024) });
  const tooLarge = await request('/api/applications', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: big,
  });
  record(
    'oversized body is rejected with 413',
    tooLarge.status === 413,
    `status ${tooLarge.status}`
  );

  const malformed = await request('/api/applications', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{not-json',
  });
  record(
    'malformed JSON is rejected with 400',
    malformed.status === 400,
    `status ${malformed.status}`
  );
}

async function checkRateLimitHeaders() {
  const response = await request('/api/health');
  const limit =
    response.headers.get('ratelimit-limit') ??
    response.headers.get('ratelimit-policy') ??
    response.headers.get('x-ratelimit-limit');

  record('rate limit headers are present', Boolean(limit), limit ?? 'missing');
}

async function checkWebhookSignature() {
  const response = await request('/api/subscriptions/webhook', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{}',
  });

  record(
    'unsigned webhook is rejected',
    response.status === 400 || response.status === 503,
    `status ${response.status}`
  );
}

async function main() {
  console.log(`Security checks against ${baseUrl}\n`);

  try {
    await checkHealthHeaders();
    await checkCors();
    await checkAuthGuard();
    await checkBodyLimits();
    await checkRateLimitHeaders();
    await checkWebhookSignature();
  } catch (error) {
    console.error(`\nCheck run failed: ${error.message}`);
    process.exitCode = 1;
    return;
  }

  const failed = results.filter((result) => !result.passed).length;

  console.log(
    `\n${results.length - failed}/${results.length} checks passed`
  );

  if (failed > 0) {
    process.exitCode = 1;
  }
}

main();
