import '../config/env.js';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { connectDB, disconnectDB } from '../config/db.js';
import User from '../models/User.js';
import { ROLES } from '../config/constants.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const DISALLOWED_EXAMPLE_EMAILS = new Set([
  'admin@example.com',
  'change_me_admin_email@example.com',
  'admin@civicfix.com',
  'admin@yourdomain.com',
  'admin@your-domain.com',
]);

const DISALLOWED_EXAMPLE_PASSWORDS = new Set([
  'replacewithstrongadminpassword123!',
  'change_me_set_strong_admin_password',
  'password123!',
  'password123',
  'admin123!',
  'admin@123',
  'admin12345',
]);

const PLACEHOLDER_PASSWORD_FRAGMENTS = [
  'change_me',
  'replace_with',
  'replacewith',
  'your_password',
  'placeholder',
];

function validateAdminEmail(normalizedEmail) {
  if (!EMAIL_REGEX.test(normalizedEmail)) {
    return 'ADMIN_EMAIL must be a valid email address.';
  }
  if (
    DISALLOWED_EXAMPLE_EMAILS.has(normalizedEmail) ||
    normalizedEmail.includes('change_me') ||
    normalizedEmail.includes('replace_with')
  ) {
    return 'ADMIN_EMAIL cannot be a known example or placeholder address. Set your own dedicated administrator email.';
  }
  return null;
}

function validateAdminPassword(password) {
  if (typeof password !== 'string' || password.length < 10) {
    return 'ADMIN_PASSWORD must be at least 10 characters long.';
  }

  const lower = password.trim().toLowerCase();
  if (
    DISALLOWED_EXAMPLE_PASSWORDS.has(lower) ||
    PLACEHOLDER_PASSWORD_FRAGMENTS.some((fragment) => lower.includes(fragment))
  ) {
    return 'ADMIN_PASSWORD cannot be a known example or placeholder password. Choose a unique strong password.';
  }

  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasDigit = /\d/.test(password);
  if (!hasUpper || !hasLower || !hasDigit) {
    return 'ADMIN_PASSWORD must include at least one uppercase letter, one lowercase letter, and one number.';
  }
  return null;
}

/**
 * Provision the initial administrator account securely.
 * - Rejects known example/placeholder ADMIN_EMAIL and ADMIN_PASSWORD values.
 * - Never promotes an existing citizen account (prevents accidental privilege escalation).
 * - Safe and idempotent when an administrator account with ADMIN_EMAIL already exists.
 * - Never logs passwords or sensitive credentials.
 */
export async function seedAdminAccount({
  name = process.env.ADMIN_NAME,
  email = process.env.ADMIN_EMAIL,
  password = process.env.ADMIN_PASSWORD,
} = {}) {
  if (!name || !email || !password) {
    throw new Error(
      'ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD must be configured in your environment.'
    );
  }

  const trimmedName = String(name).trim();
  const normalizedEmail = String(email).trim().toLowerCase();

  if (trimmedName.length < 2 || trimmedName.length > 80) {
    throw new Error('ADMIN_NAME must be between 2 and 80 characters.');
  }

  const emailError = validateAdminEmail(normalizedEmail);
  if (emailError) {
    throw new Error(emailError);
  }

  const passwordError = validateAdminPassword(password);
  if (passwordError) {
    throw new Error(passwordError);
  }

  const existingUser = await User.findOne({ email: normalizedEmail });

  if (existingUser) {
    if (existingUser.role === ROLES.ADMIN) {
      return {
        status: 'exists',
        message: 'Administrator account already exists. Skipping creation.',
      };
    }

    // Security safeguard: NEVER silently promote an existing citizen account to administrator
    throw new Error(
      'Refusing to seed administrator: an existing citizen account already uses this email. ' +
        'Configure a dedicated ADMIN_EMAIL that is not registered as a citizen account.'
    );
  }

  await User.create({
    name: trimmedName,
    email: normalizedEmail,
    password,
    role: ROLES.ADMIN,
  });

  return {
    status: 'created',
    message: 'Initial CivicFix administrator account provisioned successfully.',
  };
}

async function runCli() {
  if (!process.env.MONGODB_URI) {
    console.error('Error: MONGODB_URI is not set in your .env file.');
    process.exit(1);
  }

  try {
    await connectDB(process.env.MONGODB_URI);
    const result = await seedAdminAccount();
    console.log(result.message);
  } catch (error) {
    console.error('Administrator seeding aborted:', error.message);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
}

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectExecution) {
  runCli();
}
