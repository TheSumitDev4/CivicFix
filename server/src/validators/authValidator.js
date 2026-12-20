import { AppError } from '../utils/AppError.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateRegisterInput(req, _res, next) {
  const { name, email, password } = req.body || {};
  const errors = [];

  if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 80) {
    errors.push({ field: 'name', message: 'Full name must be between 2 and 80 characters.' });
  }

  if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim().toLowerCase())) {
    errors.push({ field: 'email', message: 'Please provide a valid email address.' });
  }

  if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
    errors.push({ field: 'password', message: 'Password must be between 8 and 128 characters.' });
  }

  if (errors.length > 0) {
    return next(new AppError('Validation failed. Please check your input.', 400, errors));
  }

  req.validatedBody = {
    name: name.trim(),
    email: email.trim().toLowerCase(),
    password,
  };
  return next();
}

export function validateLoginInput(req, _res, next) {
  const { email, password } = req.body || {};
  const errors = [];

  if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim().toLowerCase())) {
    errors.push({ field: 'email', message: 'Please provide a valid email address.' });
  }

  if (typeof password !== 'string' || password.length === 0) {
    errors.push({ field: 'password', message: 'Password is required.' });
  }

  if (errors.length > 0) {
    return next(new AppError('Validation failed. Please check your credentials.', 400, errors));
  }

  req.validatedBody = {
    email: email.trim().toLowerCase(),
    password,
  };
  return next();
}
