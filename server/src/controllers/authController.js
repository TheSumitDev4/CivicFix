import User from '../models/User.js';
import { ROLES } from '../config/constants.js';
import { AppError } from '../utils/AppError.js';
import { signToken, setAuthCookie, clearAuthCookie } from '../utils/jwt.js';

function sanitizeUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

export async function register(req, res, next) {
  const { name, email, password } = req.validatedBody;

  const existing = await User.findOne({ email });
  if (existing) {
    return next(new AppError('An account with this email address already exists.', 409));
  }

  // Public registration MUST ALWAYS create a citizen; never trust req.body.role
  const user = await User.create({
    name,
    email,
    password,
    role: ROLES.CITIZEN,
  });

  const token = signToken(user);
  setAuthCookie(res, token);

  return res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    user: sanitizeUser(user),
  });
}

export async function login(req, res, next) {
  const { email, password } = req.validatedBody;

  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    return next(new AppError('Invalid email address or password.', 401));
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    return next(new AppError('Invalid email address or password.', 401));
  }

  const token = signToken(user);
  setAuthCookie(res, token);

  return res.status(200).json({
    success: true,
    message: 'Signed in successfully.',
    user: sanitizeUser(user),
  });
}

export async function logout(_req, res) {
  clearAuthCookie(res);
  return res.status(200).json({
    success: true,
    message: 'Signed out successfully.',
  });
}

export async function getMe(req, res) {
  return res.status(200).json({
    success: true,
    user: sanitizeUser(req.user),
  });
}
