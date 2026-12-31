import { betterAuth, APIError } from 'better-auth';
import { Pool } from 'pg';
import nodemailer from 'nodemailer';

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is not configured');
}

const database = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const appUrl =
  process.env.BETTER_AUTH_URL ||
  process.env.NEXT_PUBLIC_APP_URL ||
  (process.env.NODE_ENV === 'production'
    ? undefined
    : 'http://localhost:3000');

if (!appUrl) {
  throw new Error('BETTER_AUTH_URL is not configured for production');
}

const trustedOrigins = new Set<string>([
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:3002',
  appUrl,
  ...(process.env.BETTER_AUTH_TRUSTED_ORIGINS || '')
    .split(',')
    .map(v => v.trim())
    .filter(Boolean),
]);

const socialProviders: {
  google?: { clientId: string; clientSecret: string };
  github?: { clientId: string; clientSecret: string };
} = {};

if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  socialProviders.google = {
    clientId: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  };
}

if (process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET) {
  socialProviders.github = {
    clientId: process.env.GITHUB_CLIENT_ID,
    clientSecret: process.env.GITHUB_CLIENT_SECRET,
  };
}

async function sendVerificationEmail(to: string, url: string) {
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;

  if (!smtpUser || !smtpPass) {
    throw new Error('SMTP_USER and SMTP_PASS are not configured');
  }

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
  });

  await transporter.sendMail({
    from: `"Bazar-Dor" <${smtpUser}>`,
    to,
    subject: 'Verify your Bazar-Dor email address',
    text: `Welcome to Bazar-Dor!

Please verify your email address by opening this link:

${url}

If you did not create this account, you can ignore this email.`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:24px;color:#222">
        <h2>Welcome to Bazar-Dor!</h2>
        <p>Please verify your email address to activate your account.</p>
        <p>
          <a href="${url}" style="display:inline-block;padding:12px 22px;background:#2563eb;color:#fff;text-decoration:none;border-radius:6px">
            Verify Email Address
          </a>
        </p>
        <p>If the button does not work, open this link:</p>
        <p><a href="${url}">Verify your email</a></p>
        <p>If you did not create this account, you can ignore this email.</p>
      </div>
    `,
  });
}

async function sendPasswordResetEmail(to: string, url: string) {
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;

  if (!smtpUser || !smtpPass) {
    throw new Error('SMTP_USER and SMTP_PASS are not configured');
  }

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
  });

  await transporter.sendMail({
    from: `"Bazar-Dor" <${smtpUser}>`,
    to,
    subject: 'Reset your Bazar-Dor password',
    text: `We received a request to reset your Bazar-Dor password.

Open this link to choose a new password:

${url}

If you did not request this, you can safely ignore this email.`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:24px;color:#222">
        <h2>Password Reset Request</h2>
        <p>We received a request to reset your Bazar-Dor password.</p>
        <p>
          <a href="${url}" style="display:inline-block;padding:12px 22px;background:#2563eb;color:#fff;text-decoration:none;border-radius:6px">
            Reset Password
          </a>
        </p>
        <p>If the button does not work, open this link:</p>
        <p><a href="${url}">Reset your password</a></p>
        <p>If you did not request this, you can safely ignore this email.</p>
      </div>
    `,
  });
}


async function isUserSuspended(userId: string): Promise<boolean> {
  const result = await database.query(
    'SELECT 1 FROM user_suspensions WHERE user_id = $1 LIMIT 1',
    [userId]
  );
  return (result.rowCount ?? 0) > 0;
}

async function isEmailSuspended(email: string): Promise<boolean> {
  const result = await database.query(
    `SELECT 1 FROM user_suspensions s
     JOIN "user" u ON u.id = s.user_id
     WHERE lower(u.email) = lower($1) LIMIT 1`,
    [email]
  );
  return (result.rowCount ?? 0) > 0;
}

export const auth = betterAuth({
  secret: process.env.BETTER_AUTH_SECRET,
  database,
  baseURL: appUrl,
  trustedOrigins: [...trustedOrigins],

  user: {
    validateUserInfo: async ({ user }) => {
      if (typeof user.email !== 'string') return;

      if (await isEmailSuspended(user.email)) {
        return {
          error: 'account_suspended',
          errorDescription: 'This account has been suspended. Please contact support.',
        };
      }
    },
  },

  account: {
    accountLinking: {
      enabled: true,
    },
  },

  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    sendResetPassword: async ({ user, url }) => {
      await sendPasswordResetEmail(user.email, url);
    },
    resetPasswordTokenExpiresIn: 3600,
  },

  emailVerification: {
    sendOnSignUp: true,
    expiresIn: 3600,
    sendVerificationEmail: async ({ user, url }) => {
      await sendVerificationEmail(user.email, url);
    },
  },
  databaseHooks: {
    session: {
      create: {
        before: async (session) => {
          if (await isUserSuspended(session.userId)) {
            throw new APIError('FORBIDDEN', {
              code: 'ACCOUNT_SUSPENDED',
              message: 'This account has been suspended. Please contact support.',
            });
          }
        },
      },
    },
  },


  socialProviders,
});
