export const CATEGORIES = [
  'Roads',
  'Garbage',
  'Water Supply',
  'Streetlights',
  'Drainage',
];

export const STATUSES = [
  'Submitted',
  'Under Review',
  'Assigned',
  'In Progress',
  'Resolved',
  'Rejected',
];

export const DEPARTMENTS = [
  'Public Works & Roads',
  'Sanitation & Solid Waste',
  'Water Supply & Distribution',
  'Electrical & Street Lighting',
  'Stormwater & Drainage',
  'Municipal Engineering',
];

export const VALID_STATUS_TRANSITIONS = {
  Submitted: ['Under Review', 'Assigned', 'Rejected'],
  'Under Review': ['Assigned', 'In Progress', 'Rejected'],
  Assigned: ['In Progress', 'Resolved', 'Rejected'],
  'In Progress': ['Resolved', 'Rejected'],
  Resolved: [],
  Rejected: [],
};

export const STATUS_STYLES = {
  Submitted: {
    bg: 'bg-slate-100',
    text: 'text-slate-700',
    border: 'border-slate-200',
    dot: 'bg-slate-500',
    chart: '#64748b',
  },
  'Under Review': {
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    border: 'border-amber-200',
    dot: 'bg-amber-500',
    chart: '#d97706',
  },
  Assigned: {
    bg: 'bg-brand-50',
    text: 'text-brand-800',
    border: 'border-brand-200',
    dot: 'bg-brand-600',
    chart: '#1d4f96',
  },
  'In Progress': {
    bg: 'bg-indigo-50',
    text: 'text-indigo-800',
    border: 'border-indigo-200',
    dot: 'bg-indigo-500',
    chart: '#4f46e5',
  },
  Resolved: {
    bg: 'bg-civic-50',
    text: 'text-civic-800',
    border: 'border-civic-200',
    dot: 'bg-civic-600',
    chart: '#0f7d50',
  },
  Rejected: {
    bg: 'bg-rose-50',
    text: 'text-rose-800',
    border: 'border-rose-200',
    dot: 'bg-rose-500',
    chart: '#e11d48',
  },
};
