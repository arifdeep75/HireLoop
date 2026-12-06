import 'dotenv/config';

import {
  getMailStatus,
  sendOtpEmail,
  verifyMailConnection,
} from '../services/mailer.js';

const recipient = (
  process.argv[2] ||
  process.env.MAIL_TEST_TO ||
  process.env.SMTP_USER ||
  ''
).trim();
const status = getMailStatus();

console.log(
  `Email configured: ${status.configured ? 'yes' : 'no'}${
    status.configured
      ? ` (provider=${status.provider}${status.host ? `, host=${status.host}` : ''}, from=${status.from})`
      : ''
  }`
);

if (!status.configured) {
  console.error('');
  console.error('Email is not configured yet. Add ONE of these to server/.env:');
  console.error('');
  console.error('Resend (API key):');
  console.error('  RESEND_API_KEY=re_xxxxxxxxxxxxxxxx');
  console.error('  MAIL_FROM=HireLoop <onboarding@resend.dev>   # or your verified domain');
  console.error('');
  console.error('SMTP (Gmail app password):');
  console.error('  SMTP_HOST=smtp.gmail.com');
  console.error('  SMTP_PORT=587');
  console.error('  SMTP_SECURE=false');
  console.error('  SMTP_USER=your-address@gmail.com');
  console.error('  SMTP_PASS=your-16-character-app-password');
  console.error('  MAIL_FROM=your-address@gmail.com');
  process.exit(1);
}

if (!recipient) {
  console.error(
    'No recipient. Pass an email address: npm run mail:check -- you@example.com'
  );
  process.exit(1);
}

const connection = await verifyMailConnection();

if (!connection.ok) {
  console.error(`${status.provider} connection failed: ${connection.error}`);
  console.error('Check the API key / SMTP credentials in server/.env.');
  process.exit(1);
}

console.log(`${status.provider} connection verified.`);

await sendOtpEmail({
  email: recipient,
  otp: '123456',
  type: 'forget-password',
});

console.log(
  `Test email sent to ${recipient}. Check the inbox and spam folder.`
);
