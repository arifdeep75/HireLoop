import nodemailer from 'nodemailer';

const isProduction = process.env.NODE_ENV === 'production';

const smtpHost = process.env.SMTP_HOST;
const smtpUser = process.env.SMTP_USER;
const smtpPass = process.env.SMTP_PASS;

export const isMailConfigured = Boolean(smtpHost && smtpUser && smtpPass);

let transporter = null;

function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: smtpHost,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });
  }

  return transporter;
}

export async function sendMail({ to, subject, text, html }) {
  if (!isMailConfigured) {
    if (isProduction) {
      throw new Error('SMTP email delivery is not configured.');
    }

    console.log(`[email:dev] to=${to}`);
    console.log(`[email:dev] subject=${subject}`);
    console.log(text);
    return { dev: true };
  }

  return getTransporter().sendMail({
    from: process.env.MAIL_FROM || smtpUser,
    to,
    subject,
    text,
    html,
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

  await sendMail({ to: email, subject: copy.subject, text, html });
}
