import jwt from 'jsonwebtoken';

export const AUTH_COOKIE_NAME = 'civicfix_token';

const VALID_SAME_SITE = new Set(['strict', 'lax', 'none']);

function parseDurationToMs(duration = '7d') {
  const match = /^(\d+)([smhd])$/i.exec(String(duration).trim());
  if (!match) {
    return 7 * 24 * 60 * 60 * 1000;
  }
  const value = Number(match[1]);
  const unit = match[2].toLowerCase();
  const multipliers = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };
  return value * multipliers[unit];
}

function getCookieSecurityOptions() {
  const isProduction = process.env.NODE_ENV === 'production';
  const configuredSameSite = (process.env.COOKIE_SAME_SITE || '').trim().toLowerCase();
  const sameSite = VALID_SAME_SITE.has(configuredSameSite)
    ? configuredSameSite
    : isProduction
      ? 'none'
      : 'lax';

  // Browsers require Secure when SameSite=None
  const secure = isProduction || sameSite === 'none';

  return {
    httpOnly: true,
    secure,
    sameSite,
    path: '/',
  };
}

export function signToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not configured.');
  }
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';

  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
    },
    secret,
    { expiresIn }
  );
}

export function verifyToken(token) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not configured.');
  }
  return jwt.verify(token, secret);
}

export function setAuthCookie(res, token) {
  const maxAge = parseDurationToMs(process.env.JWT_EXPIRES_IN || '7d');
  res.cookie(AUTH_COOKIE_NAME, token, {
    ...getCookieSecurityOptions(),
    maxAge,
  });
}

export function clearAuthCookie(res) {
  res.clearCookie(AUTH_COOKIE_NAME, getCookieSecurityOptions());
}
