import Complaint from '../models/Complaint.js';
import { CATEGORIES, STATUSES, ROLES } from '../config/constants.js';
import { AppError } from '../utils/AppError.js';
import { getAllowedNextStatuses } from '../utils/statusTransitions.js';
import { uploadImageBuffer, deleteImageByPublicId } from '../services/cloudinaryService.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function formatPublicReporterName(fullName = '') {
  const parts = String(fullName).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'Community Member';
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
}

export function serializeComplaint(complaintDoc, currentUser = null, { includeReporterContact = false } = {}) {
  const obj = typeof complaintDoc.toObject === 'function' ? complaintDoc.toObject() : { ...complaintDoc };
  const currentUserId = currentUser?._id?.toString() || null;

  const reportedById =
    obj.reportedBy && typeof obj.reportedBy === 'object' && obj.reportedBy._id
      ? obj.reportedBy._id.toString()
      : obj.reportedBy?.toString() || null;

  const rawReporterName =
    obj.reportedBy && typeof obj.reportedBy === 'object' ? obj.reportedBy.name : '';

  const upvotesList = Array.isArray(obj.upvotes) ? obj.upvotes.map((u) => u.toString()) : [];
  const hasUpvoted = currentUserId ? upvotesList.includes(currentUserId) : false;
  const isOwner = Boolean(currentUserId && reportedById && currentUserId === reportedById);

  const result = {
    id: obj._id.toString(),
    title: obj.title,
    description: obj.description,
    category: obj.category,
    area: obj.area,
    address: obj.address,
    imageUrl: obj.imageUrl || '',
    status: obj.status,
    department: obj.department || '',
    resolutionNotes: obj.resolutionNotes || '',
    rejectionReason: obj.rejectionReason || '',
    upvoteCount: obj.upvoteCount || 0,
    hasUpvoted,
    isOwner,
    reporterName: includeReporterContact ? rawReporterName || 'Community Member' : formatPublicReporterName(rawReporterName),
    statusHistory: (obj.statusHistory || []).map((entry) => ({
      id: entry._id?.toString(),
      status: entry.status,
      note: entry.note || '',
      department: entry.department || '',
      updatedByName:
        entry.updatedByRole === ROLES.ADMIN
          ? entry.updatedByName || 'Municipal Admin'
          : formatPublicReporterName(entry.updatedByName || rawReporterName),
      updatedByRole: entry.updatedByRole,
      updatedAt: entry.updatedAt,
    })),
    resolvedAt: obj.resolvedAt || null,
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
  };

  if (includeReporterContact && obj.reportedBy && typeof obj.reportedBy === 'object') {
    result.reporterEmail = obj.reportedBy.email || '';
    result.allowedNextStatuses = getAllowedNextStatuses(obj.status);
  }

  return result;
}

export async function getPublicStats(_req, res) {
  const [statusBuckets, categoryBuckets] = await Promise.all([
    Complaint.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Complaint.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
  ]);

  const statusMap = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  for (const row of statusBuckets) {
    if (row._id in statusMap) {
      statusMap[row._id] = row.count;
    }
  }

  const total = Object.values(statusMap).reduce((sum, n) => sum + n, 0);
  const resolved = statusMap.Resolved;
  const inProgress = statusMap['Under Review'] + statusMap.Assigned + statusMap['In Progress'];
  const open = statusMap.Submitted + inProgress;

  const byCategory = CATEGORIES.map((category) => {
    const found = categoryBuckets.find((b) => b._id === category);
    return { category, count: found ? found.count : 0 };
  });

  return res.status(200).json({
    success: true,
    stats: {
      total,
      resolved,
      inProgress,
      open,
      rejected: statusMap.Rejected,
      resolutionRate: total > 0 ? Math.round((resolved / total) * 100) : 0,
      byCategory,
    },
  });
}

export async function getPublicComplaints(req, res) {
  const search = typeof req.query.search === 'string' ? req.query.search : '';
  const category = typeof req.query.category === 'string' ? req.query.category : '';
  const status = typeof req.query.status === 'string' ? req.query.status : '';
  const area = typeof req.query.area === 'string' ? req.query.area : '';
  const sort = typeof req.query.sort === 'string' ? req.query.sort : 'newest';
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 12));

  const filter = {};

  if (category && CATEGORIES.includes(String(category))) {
    filter.category = String(category);
  }

  if (status && STATUSES.includes(String(status))) {
    filter.status = String(status);
  }

  if (area && String(area).trim()) {
    filter.area = { $regex: escapeRegex(String(area).trim()), $options: 'i' };
  }

  if (search && String(search).trim()) {
    const rx = { $regex: escapeRegex(String(search).trim()), $options: 'i' };
    filter.$or = [{ title: rx }, { description: rx }, { area: rx }, { address: rx }];
  }

  const sortMap = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    upvotes: { upvoteCount: -1, createdAt: -1 },
  };
  const sortOption = sortMap[sort] || sortMap.newest;

  const [complaints, total] = await Promise.all([
    Complaint.find(filter)
      .populate('reportedBy', 'name')
      .sort(sortOption)
      .skip((page - 1) * limit)
      .limit(limit),
    Complaint.countDocuments(filter),
  ]);

  return res.status(200).json({
    success: true,
    complaints: complaints.map((c) => serializeComplaint(c, req.user)),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
}

export async function getMyComplaints(req, res) {
  const status = typeof req.query.status === 'string' ? req.query.status : '';
  const category = typeof req.query.category === 'string' ? req.query.category : '';
  const search = typeof req.query.search === 'string' ? req.query.search : '';
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 12));

  const baseFilter = { reportedBy: req.user._id };
  const filter = { ...baseFilter };

  if (status && STATUSES.includes(String(status))) {
    filter.status = String(status);
  }
  if (category && CATEGORIES.includes(String(category))) {
    filter.category = String(category);
  }
  if (search && String(search).trim()) {
    const rx = { $regex: escapeRegex(String(search).trim()), $options: 'i' };
    filter.$or = [{ title: rx }, { description: rx }, { area: rx }, { address: rx }];
  }

  const [complaints, total, summaryAgg] = await Promise.all([
    Complaint.find(filter)
      .populate('reportedBy', 'name')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Complaint.countDocuments(filter),
    Complaint.aggregate([
      { $match: baseFilter },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
  ]);

  const counts = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  for (const row of summaryAgg) {
    if (row._id in counts) {
      counts[row._id] = row.count;
    }
  }

  const totalMine = Object.values(counts).reduce((sum, n) => sum + n, 0);

  return res.status(200).json({
    success: true,
    complaints: complaints.map((c) => serializeComplaint(c, req.user)),
    summary: {
      total: totalMine,
      submitted: counts.Submitted,
      inProgress: counts['Under Review'] + counts.Assigned + counts['In Progress'],
      resolved: counts.Resolved,
      rejected: counts.Rejected,
    },
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
}

export async function getComplaintById(req, res, next) {
  const isAdmin = req.user?.role === ROLES.ADMIN;
  const populateFields = isAdmin ? 'name email' : 'name';

  const complaint = await Complaint.findById(req.params.id).populate('reportedBy', populateFields);
  if (!complaint) {
    return next(new AppError('Complaint not found.', 404));
  }

  return res.status(200).json({
    success: true,
    complaint: serializeComplaint(complaint, req.user, { includeReporterContact: isAdmin }),
  });
}

export async function createComplaint(req, res) {
  const { title, description, category, area, address } = req.validatedBody;

  let imageUrl = '';
  let imagePublicId = '';

  if (req.file) {
    const uploaded = await uploadImageBuffer(req.file.buffer, req.file.mimetype);
    imageUrl = uploaded.imageUrl;
    imagePublicId = uploaded.imagePublicId;
  }

  const complaint = await Complaint.create({
    title,
    description,
    category,
    area,
    address,
    imageUrl,
    imagePublicId,
    status: 'Submitted',
    reportedBy: req.user._id,
    statusHistory: [
      {
        status: 'Submitted',
        note: 'Civic issue reported by citizen.',
        updatedBy: req.user._id,
        updatedByName: req.user.name,
        updatedByRole: req.user.role,
        updatedAt: new Date(),
      },
    ],
  });

  await complaint.populate('reportedBy', 'name');

  return res.status(201).json({
    success: true,
    message: 'Complaint submitted successfully.',
    complaint: serializeComplaint(complaint, req.user),
  });
}

export async function updateComplaint(req, res, next) {
  const complaint = await Complaint.findById(req.params.id).select('+imagePublicId');
  if (!complaint) {
    return next(new AppError('Complaint not found.', 404));
  }

  if (complaint.reportedBy.toString() !== req.user._id.toString()) {
    return next(new AppError('You are not authorized to edit another citizen’s complaint.', 403));
  }

  if (complaint.status !== 'Submitted') {
    return next(
      new AppError(
        `Complaints can only be edited while in "Submitted" status (current status: ${complaint.status}).`,
        400
      )
    );
  }

  const updates = { ...req.validatedBody };

  if (req.file) {
    const uploaded = await uploadImageBuffer(req.file.buffer, req.file.mimetype);
    const previousPublicId = complaint.imagePublicId;
    updates.imageUrl = uploaded.imageUrl;
    updates.imagePublicId = uploaded.imagePublicId;
    if (previousPublicId) {
      await deleteImageByPublicId(previousPublicId);
    }
  }

  Object.assign(complaint, updates);
  await complaint.save();
  await complaint.populate('reportedBy', 'name');

  return res.status(200).json({
    success: true,
    message: 'Complaint updated successfully.',
    complaint: serializeComplaint(complaint, req.user),
  });
}

export async function deleteComplaint(req, res, next) {
  const complaint = await Complaint.findById(req.params.id).select('+imagePublicId');
  if (!complaint) {
    return next(new AppError('Complaint not found.', 404));
  }

  if (complaint.reportedBy.toString() !== req.user._id.toString()) {
    return next(new AppError('You are not authorized to delete another citizen’s complaint.', 403));
  }

  if (complaint.status !== 'Submitted') {
    return next(
      new AppError(
        `Complaints can only be withdrawn while in "Submitted" status (current status: ${complaint.status}).`,
        400
      )
    );
  }

  if (complaint.imagePublicId) {
    await deleteImageByPublicId(complaint.imagePublicId);
  }

  await complaint.deleteOne();

  return res.status(200).json({
    success: true,
    message: 'Complaint deleted successfully.',
  });
}

export async function upvoteComplaint(req, res, next) {
  const userId = req.user._id;
  const complaintId = req.params.id;

  // Atomic operation: only adds userId and increments upvoteCount if userId is NOT already in upvotes
  const updated = await Complaint.findOneAndUpdate(
    { _id: complaintId, upvotes: { $ne: userId } },
    {
      $addToSet: { upvotes: userId },
      $inc: { upvoteCount: 1 },
    },
    { returnDocument: 'after' }
  );

  if (!updated) {
    const exists = await Complaint.exists({ _id: complaintId });
    if (!exists) {
      return next(new AppError('Complaint not found.', 404));
    }
    return next(new AppError('You have already upvoted this complaint.', 409));
  }

  return res.status(200).json({
    success: true,
    message: 'Complaint upvoted.',
    upvoteCount: updated.upvoteCount,
    hasUpvoted: true,
  });
}

export async function removeUpvote(req, res, next) {
  const userId = req.user._id;
  const complaintId = req.params.id;

  // Atomic operation: only pulls userId and decrements upvoteCount if userId IS currently in upvotes
  const updated = await Complaint.findOneAndUpdate(
    { _id: complaintId, upvotes: userId },
    {
      $pull: { upvotes: userId },
      $inc: { upvoteCount: -1 },
    },
    { returnDocument: 'after' }
  );

  if (!updated) {
    const exists = await Complaint.exists({ _id: complaintId });
    if (!exists) {
      return next(new AppError('Complaint not found.', 404));
    }
    return next(new AppError('You have not upvoted this complaint.', 400));
  }

  return res.status(200).json({
    success: true,
    message: 'Upvote removed.',
    upvoteCount: updated.upvoteCount,
    hasUpvoted: false,
  });
}
