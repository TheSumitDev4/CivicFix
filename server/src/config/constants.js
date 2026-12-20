export const ROLES = Object.freeze({
  CITIZEN: 'citizen',
  ADMIN: 'admin',
});

export const CATEGORIES = Object.freeze([
  'Roads',
  'Garbage',
  'Water Supply',
  'Streetlights',
  'Drainage',
]);

export const STATUSES = Object.freeze([
  'Submitted',
  'Under Review',
  'Assigned',
  'In Progress',
  'Resolved',
  'Rejected',
]);

export const DEPARTMENTS = Object.freeze([
  'Public Works & Roads',
  'Sanitation & Solid Waste',
  'Water Supply & Distribution',
  'Electrical & Street Lighting',
  'Stormwater & Drainage',
  'Municipal Engineering',
]);

export const VALID_STATUS_TRANSITIONS = Object.freeze({
  Submitted: ['Under Review', 'Assigned', 'Rejected'],
  'Under Review': ['Assigned', 'In Progress', 'Rejected'],
  Assigned: ['In Progress', 'Resolved', 'Rejected'],
  'In Progress': ['Resolved', 'Rejected'],
  Resolved: [],
  Rejected: [],
});

export const ALLOWED_IMAGE_MIME_TYPES = Object.freeze([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
