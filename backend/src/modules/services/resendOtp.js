import crypto from 'crypto';
import EmailOtp from '../models/EmailOtp.js';

const RESEND_API_URL = 'https://api.resend.com/emails';
const OTP_EXPIRY_MS = 15 * 60 * 1000;
const MAX_OTP_TRIES = 5;

function getResendApiKey() {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error('RESEND_API_KEY is not configured');
  }
  return apiKey;
}

function getFromEmail() {
  return process.env.RESEND_FROM_EMAIL || 'Ex-Servicemen Foundation <onboarding@resend.dev>';
}

function getAppName() {
  return process.env.APP_NAME || process.env.SIGNOPS_APP_NAME || 'Ex-Servicemen Foundation';
}

function hashOtpCode(email, code) {
  const secret = process.env.JWT_SECRET || 'devsecret';
  return crypto
    .createHmac('sha256', secret)
    .update(`${email.toLowerCase()}:${String(code).trim()}`)
    .digest('hex');
}

function extractResendError(data, fallback) {
  if (typeof data?.message === 'string') return data.message;
  if (typeof data?.error?.message === 'string') return data.error.message;
  if (typeof data?.error === 'string') return data.error;
  return fallback;
}

function buildOtpEmailHtml({ appName, code }) {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; color: #1f2937;">
      <h2 style="margin: 0 0 16px; color: #0f172a;">${appName}</h2>
      <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.5;">
        Use the following 6-digit verification code to complete your registration:
      </p>
      <div style="background: #f1f5f9; border-radius: 8px; padding: 16px; text-align: center; margin: 20px 0;">
        <span style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #0f172a;">${code}</span>
      </div>
      <p style="margin: 0 0 8px; font-size: 13px; color: #475569;">
        This code expires in 15 minutes.
      </p>
      <p style="margin: 0; font-size: 13px; color: #64748b;">
        If you did not request this code, you can safely ignore this email.
      </p>
    </div>
  `.trim();
}

/**
 * Generate and send a 6-digit email OTP using the Resend API.
 */
export async function sendEmailOtp({ email }) {
  const apiKey = getResendApiKey();
  const normalizedEmail = email.trim().toLowerCase();
  const code = crypto.randomInt(100000, 1000000).toString();
  const expiresAt = new Date(Date.now() + OTP_EXPIRY_MS);
  const appName = getAppName();

  // Remove any previous pending OTPs for this email
  await EmailOtp.deleteMany({ email: normalizedEmail });

  const otpDoc = await EmailOtp.create({
    email: normalizedEmail,
    codeHash: hashOtpCode(normalizedEmail, code),
    triesLeft: MAX_OTP_TRIES,
    expiresAt,
  });

  try {
    const response = await fetch(RESEND_API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: getFromEmail(),
        to: [normalizedEmail],
        subject: `${code} is your ${appName} verification code`,
        html: buildOtpEmailHtml({ appName, code }),
        text: `Your ${appName} verification code is: ${code}\n\nThis code expires in 15 minutes.`,
      }),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const err = new Error(extractResendError(data, 'Failed to send OTP email'));
      err.status = response.status;
      throw err;
    }

    return {
      otp_id: otpDoc._id.toString(),
      status: 'sent',
      expires_at: expiresAt.toISOString(),
      email_id: data.id,
    };
  } catch (err) {
    await EmailOtp.deleteOne({ _id: otpDoc._id }).catch(() => {});
    throw err;
  }
}

/**
 * Verify a 6-digit email OTP stored in MongoDB.
 */
export async function verifyEmailOtp({ otpId, code }) {
  const otpDoc = await EmailOtp.findById(otpId);

  if (!otpDoc || otpDoc.expiresAt < new Date()) {
    if (otpDoc) {
      await EmailOtp.deleteOne({ _id: otpDoc._id }).catch(() => {});
    }
    return {
      ok: false,
      valid: false,
      message: 'Verification code has expired. Please request a new one.',
    };
  }

  if (otpDoc.triesLeft <= 0) {
    await EmailOtp.deleteOne({ _id: otpDoc._id }).catch(() => {});
    return {
      ok: false,
      valid: false,
      triesLeft: 0,
      message: 'Too many failed attempts. Please request a new code.',
    };
  }

  const submittedHash = hashOtpCode(otpDoc.email, code);
  const expectedBuf = Buffer.from(otpDoc.codeHash, 'hex');
  const submittedBuf = Buffer.from(submittedHash, 'hex');

  const isMatch =
    expectedBuf.length === submittedBuf.length &&
    crypto.timingSafeEqual(expectedBuf, submittedBuf);

  if (!isMatch) {
    otpDoc.triesLeft -= 1;
    if (otpDoc.triesLeft <= 0) {
      await EmailOtp.deleteOne({ _id: otpDoc._id }).catch(() => {});
    } else {
      await otpDoc.save();
    }

    return {
      ok: false,
      valid: false,
      triesLeft: Math.max(0, otpDoc.triesLeft),
      message: 'Invalid verification code',
    };
  }

  await EmailOtp.deleteOne({ _id: otpDoc._id }).catch(() => {});
  return {
    ok: true,
    valid: true,
  };
}
