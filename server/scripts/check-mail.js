import 'dotenv/config';

import {
  getMailStatus,
  sendOtpEmail,
  verifyMailConnection,
} from '../services/mailer.js';

const recipient = (process.argv[2] || process.env.SMTP_USER || '').trim();
const status = getMailStatus();

console.log(
  `SMTP configured: ${status.configured ? 'yes' : 'no'}${
    status.configured ? ` (${status.host} as ${status.user})` : ''
  }`
);

if (!status.configured) {
  console.error('');
  console.error('SMTP is not configured yet. Fill these in server/.env:');
  console.error('  SMTP_HOST=smtp.gmail.com');
  console.error('  SMTP_PORT=587');
  console.error('  SMTP_SECURE=false');
  console.error('  SMTP_USER=your-address@gmail.com');
  console.error('  SMTP_PASS=your-16-character-app-password');
  console.error('  MAIL_FROM=your-address@gmail.com');
  process.exit(1);
}

if (!recipient) {
  console.error('No recipient. Pass an email address: npm run mail:check -- you@example.com');
  process.exit(1);
}

const connection = await verifyMailConnection();

if (!connection.ok) {
  console.error(`SMTP connection failed: ${connection.error}`);
  console.error('Check the host, port, username and app password in server/.env.');
  process.exit(1);
}

console.log('SMTP connection verified.');

await sendOtpEmail({
  email: recipient,
  otp: '123456',
  type: 'forget-password',
});

console.log(`Test email sent to ${recipient}. Check the inbox and spam folder.`);
