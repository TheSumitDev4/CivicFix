import mongoose from 'mongoose';
import { CATEGORIES, STATUSES, DEPARTMENTS } from '../config/constants.js';
import { AppError } from '../utils/AppError.js';

export function validateObjectIdParam(paramName = 'id') {
  return (req, _res, next) => {
    const value = req.params[paramName];
    if (!mongoose.Types.ObjectId.isValid(value)) {
      return next(new AppError(`Invalid ${paramName} identifier.`, 400));
    }
    return next();
  };
}

export function validateCreateComplaint(req, _res, next) {
  const { title, description, category, area, address } = req.body || {};
  const errors = [];

  if (typeof title !== 'string' || title.trim().length < 5 || title.trim().length > 140) {
    errors.push({ field: 'title', message: 'Title must be between 5 and 140 characters.' });
  }

  if (
    typeof description !== 'string' ||
    description.trim().length < 15 ||
    description.trim().length > 2000
  ) {
    errors.push({
      field: 'description',
      message: 'Description must be between 15 and 2000 characters.',
    });
  }

  if (typeof category !== 'string' || !CATEGORIES.includes(category.trim())) {
    errors.push({
      field: 'category',
      message: `Category must be one of: ${CATEGORIES.join(', ')}.`,
    });
  }

  if (typeof area !== 'string' || area.trim().length < 2 || area.trim().length > 120) {
    errors.push({ field: 'area', message: 'Area must be between 2 and 120 characters.' });
  }

  if (typeof address !== 'string' || address.trim().length < 5 || address.trim().length > 300) {
    errors.push({ field: 'address', message: 'Address must be between 5 and 300 characters.' });
  }

  if (errors.length > 0) {
    return next(new AppError('Validation failed. Please review the complaint fields.', 400, errors));
  }

  req.validatedBody = {
    title: title.trim(),
    description: description.trim(),
    category: category.trim(),
    area: area.trim(),
    address: address.trim(),
  };

  return next();
}

export function validateUpdateComplaint(req, _res, next) {
  const { title, description, category, area, address } = req.body || {};
  const errors = [];
  const updates = {};

  if (title !== undefined) {
    if (typeof title !== 'string' || title.trim().length < 5 || title.trim().length > 140) {
      errors.push({ field: 'title', message: 'Title must be between 5 and 140 characters.' });
    } else {
      updates.title = title.trim();
    }
  }

  if (description !== undefined) {
    if (
      typeof description !== 'string' ||
      description.trim().length < 15 ||
      description.trim().length > 2000
    ) {
      errors.push({
        field: 'description',
        message: 'Description must be between 15 and 2000 characters.',
      });
    } else {
      updates.description = description.trim();
    }
  }

  if (category !== undefined) {
    if (typeof category !== 'string' || !CATEGORIES.includes(category.trim())) {
      errors.push({
        field: 'category',
        message: `Category must be one of: ${CATEGORIES.join(', ')}.`,
      });
    } else {
      updates.category = category.trim();
    }
  }

  if (area !== undefined) {
    if (typeof area !== 'string' || area.trim().length < 2 || area.trim().length > 120) {
      errors.push({ field: 'area', message: 'Area must be between 2 and 120 characters.' });
    } else {
      updates.area = area.trim();
    }
  }

  if (address !== undefined) {
    if (typeof address !== 'string' || address.trim().length < 5 || address.trim().length > 300) {
      errors.push({ field: 'address', message: 'Address must be between 5 and 300 characters.' });
    } else {
      updates.address = address.trim();
    }
  }

  if (Object.keys(updates).length === 0 && !req.file) {
    errors.push({ field: 'body', message: 'Provide at least one field to update.' });
  }

  if (errors.length > 0) {
    return next(new AppError('Validation failed.', 400, errors));
  }

  req.validatedBody = updates;
  return next();
}

export function validateAdminStatusUpdate(req, _res, next) {
  const { status, department, resolutionNotes, rejectionReason, note } = req.body || {};
  const errors = [];

  if (typeof status !== 'string' || !STATUSES.includes(status.trim())) {
    errors.push({
      field: 'status',
      message: `Status must be one of: ${STATUSES.join(', ')}.`,
    });
  }

  const cleanStatus = typeof status === 'string' ? status.trim() : '';

  if (department !== undefined && department !== '') {
    if (typeof department !== 'string' || department.trim().length < 2 || department.trim().length > 120) {
      errors.push({
        field: 'department',
        message: 'Department must be between 2 and 120 characters.',
      });
    }
  }

  if (cleanStatus === 'Rejected') {
    if (typeof rejectionReason !== 'string' || rejectionReason.trim().length < 10) {
      errors.push({
        field: 'rejectionReason',
        message: 'A clear rejection reason (at least 10 characters) is mandatory when rejecting a complaint.',
      });
    }
  }

  if (resolutionNotes !== undefined && typeof resolutionNotes !== 'string') {
    errors.push({ field: 'resolutionNotes', message: 'Resolution notes must be text.' });
  }

  if (note !== undefined && typeof note !== 'string') {
    errors.push({ field: 'note', message: 'Status note must be text.' });
  }

  if (errors.length > 0) {
    return next(new AppError('Validation failed for status update.', 400, errors));
  }

  req.validatedBody = {
    status: cleanStatus,
    department: typeof department === 'string' ? department.trim() : undefined,
    resolutionNotes: typeof resolutionNotes === 'string' ? resolutionNotes.trim() : undefined,
    rejectionReason: typeof rejectionReason === 'string' ? rejectionReason.trim() : undefined,
    note: typeof note === 'string' ? note.trim() : undefined,
  };

  return next();
}

export function validateAssignDepartment(req, _res, next) {
  const { department, note } = req.body || {};
  const errors = [];

  if (typeof department !== 'string' || department.trim().length < 2 || department.trim().length > 120) {
    errors.push({
      field: 'department',
      message: `Please provide a valid department (e.g. ${DEPARTMENTS.slice(0, 3).join(', ')}).`,
    });
  }

  if (note !== undefined && (typeof note !== 'string' || note.trim().length > 1000)) {
    errors.push({ field: 'note', message: 'Note cannot exceed 1000 characters.' });
  }

  if (errors.length > 0) {
    return next(new AppError('Validation failed for department assignment.', 400, errors));
  }

  req.validatedBody = {
    department: department.trim(),
    note: typeof note === 'string' ? note.trim() : '',
  };

  return next();
}
