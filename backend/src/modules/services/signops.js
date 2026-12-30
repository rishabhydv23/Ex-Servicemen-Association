const SIGNOPS_BASE_URL = 'https://api.signops.dev';

function getSignOpsKey() {
  const apiKey = process.env.SIGNOPS_API_KEY;
  if (!apiKey) {
    throw new Error('SIGNOPS_API_KEY is not configured');
  }
  return apiKey;
}

function extractErrorMessage(data, fallback) {
  if (typeof data?.error?.message === 'string') return data.error.message;
  if (typeof data?.message === 'string') return data.message;
  if (typeof data?.error === 'string') return data.error;
  return fallback;
}

/**
 * Send a 6-digit email OTP using the SignOps API.
 */
export async function sendEmailOtp({ email, ip, language = 'en' }) {
  const apiKey = getSignOpsKey();

  const response = await fetch(`${SIGNOPS_BASE_URL}/v1/otp/send`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email,
      app_name: process.env.SIGNOPS_APP_NAME || 'Ex-Servicemen Foundation',
      ...(ip ? { ip } : {}),
      language,
    }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(extractErrorMessage(data, 'Failed to send OTP'));
    err.status = response.status;
    throw err;
  }

  return data;
}

/**
 * Verify a 6-digit email OTP using the SignOps API.
 */
export async function verifyEmailOtp({ otpId, code }) {
  const apiKey = getSignOpsKey();

  const response = await fetch(`${SIGNOPS_BASE_URL}/v1/otp/verify`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      otp_id: otpId,
      code: String(code).trim(),
    }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok && response.status >= 500) {
    const err = new Error(extractErrorMessage(data, 'Failed to verify OTP'));
    err.status = response.status;
    throw err;
  }

  return {
    ok: response.ok,
    valid: Boolean(data.valid),
    triesLeft: data.tries_left,
    message: extractErrorMessage(data, undefined),
  };
}
