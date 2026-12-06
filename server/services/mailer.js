import nodemailer from 'nodemailer';

const RESEND_API = 'https://api.resend.com';

function getSmtpConfig() {
  return {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.MAIL_FROM || process.env.SMTP_USER || '',
  };
}

function getResendKey() {
  return (
    process.env.RESEND_API_KEY ||
    process.env.STMP_API_KEY ||
    process.env.SMTP_API_KEY ||
    ''
  ).trim();
}

function getMailFrom() {
  const configured = (process.env.MAIL_FROM || '').trim();

  if (configured) {
    return configured;
  }

  const smtp = getSmtpConfig();

  if (smtp.user) {
    return smtp.user;
  }

  return 'HireLoop <onboarding@resend.dev>';
}

function isProduction() {
  return process.env.NODE_ENV === 'production';
}

export function getMailProvider() {
  if (getResendKey()) {
    return 'resend';
  }

  const { host, user, pass } = getSmtpConfig();

  if (host && user && pass) {
    return 'smtp';
  }

  return 'none';
}

export function isMailConfigured() {
  return getMailProvider() !== 'none';
}

export function getMailStatus() {
  const provider = getMailProvider();
  const { host, user } = getSmtpConfig();

  return {
    configured: provider !== 'none',
    provider,
    host: provider === 'smtp' ? host || null : null,
    user: provider === 'smtp' ? user || null : null,
    from: provider === 'none' ? null : getMailFrom(),
  };
}

let transporter = null;
let transporterKey = '';

function getTransporter() {
  const config = getSmtpConfig();
  const key = `${config.host}:${config.port}:${config.user}`;

  if (!transporter || key !== transporterKey) {
    transporterKey = key;
    transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      auth: {
        user: config.user,
        pass: config.pass,
      },
    });
  }

  return transporter;
}

export async function verifyMailConnection() {
  const provider = getMailProvider();

  if (provider === 'none') {
    return { configured: false, ok: false };
  }

  if (provider === 'resend') {
    // Sending-only Resend keys cannot list domains, so the real validation is
    // the first send. Here we only confirm a key is present.
    return { configured: true, provider, ok: true };
  }

  try {
    await getTransporter().verify();
    return { configured: true, provider, ok: true };
  } catch (error) {
    return { configured: true, provider, ok: false, error: error.message };
  }
}

async function sendWithResend({ to, subject, text, html, replyTo }) {
  const from = getMailFrom();

  const response = await fetch(`${RESEND_API}/emails`, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${getResendKey()}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject,
      ...(text ? { text } : {}),
      ...(html ? { html } : {}),
      ...(replyTo ? { reply_to: replyTo } : {}),
    }),
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      data?.message || `Resend email request failed (${response.status}).`
    );
  }

  return data;
}

export async function sendMail({ to, subject, text, html, replyTo }) {
  const provider = getMailProvider();

  if (provider === 'none') {
    if (isProduction()) {
      throw new Error('Email delivery is not configured.');
    }

    console.log('');
    console.log('[email:dev] Email is not configured - printing the email instead.');
    console.log('[email:dev] Set RESEND_API_KEY (or STMP_API_KEY) in server/.env');
    console.log(`[email:dev] to=${to}`);
    console.log(`[email:dev] subject=${subject}`);
    console.log(text);
    return { dev: true };
  }

  if (provider === 'resend') {
    return sendWithResend({ to, subject, text, html, replyTo });
  }

  const config = getSmtpConfig();

  return getTransporter().sendMail({
    from: config.from || config.user,
    to,
    subject,
    text,
    html,
    ...(replyTo ? { replyTo } : {}),
  });
}

const OTP_COPY = {
  'email-verification': {
    subject: 'Verify your HireLoop email',
    heading: 'Verify your email address',
    intro: 'Use the code below to finish setting up your HireLoop account.',
  },
  'forget-password': {
    subject: 'Reset your HireLoop password',
    heading: 'Reset your password',
    intro: 'Use the code below to choose a new password for your account.',
  },
  'sign-in': {
    subject: 'Your HireLoop sign-in code',
    heading: 'Sign in to HireLoop',
    intro: 'Use the code below to sign in to your HireLoop account.',
  },
};

export async function sendOtpEmail({ email, otp, type }) {
  const copy = OTP_COPY[type] ?? OTP_COPY['email-verification'];
  const minutes = Math.round(
    Number(process.env.EMAIL_OTP_EXPIRES_IN_SECONDS || 600) / 60
  );

  const text = [
    copy.heading,
    '',
    copy.intro,
    '',
    `Code: ${otp}`,
    '',
    `This code expires in ${minutes} minutes.`,
    "If you didn't request this, you can safely ignore this email.",
    '',
    'HireLoop',
  ].join('\n');

  const html = `
    <div style="font-family:Arial,sans-serif;background:#F8F7F2;padding:32px">
      <div style="max-width:480px;margin:0 auto;background:#FFFFFF;border-radius:16px;padding:32px">
        <div style="width:44px;height:44px;border-radius:12px;background:#1C352B;color:#FFFFFF;font-size:22px;font-weight:bold;text-align:center;line-height:44px">H</div>
        <h1 style="color:#1C352B;font-size:22px;margin:24px 0 8px">${copy.heading}</h1>
        <p style="color:#555555;font-size:14px;line-height:22px">${copy.intro}</p>
        <div style="margin:24px 0;padding:16px;border-radius:12px;background:#EAF0EB;text-align:center">
          <span style="color:#1C352B;font-size:32px;font-weight:bold;letter-spacing:8px">${otp}</span>
        </div>
        <p style="color:#777777;font-size:12px;line-height:20px">This code expires in ${minutes} minutes. If you didn't request this, you can safely ignore this email.</p>
        <p style="color:#777777;font-size:12px;margin-bottom:0">HireLoop</p>
      </div>
    </div>
  `;

  return sendMail({ to: email, subject: copy.subject, text, html });
}
