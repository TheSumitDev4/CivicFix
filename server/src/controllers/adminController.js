import Complaint from '../models/Complaint.js';
import { CATEGORIES, STATUSES, ROLES } from '../config/constants.js';
import { AppError } from '../utils/AppError.js';
import { isValidStatusTransition, getAllowedNextStatuses } from '../utils/statusTransitions.js';
import { serializeComplaint } from './complaintController.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function getDashboardStats(_req, res) {
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
  sixMonthsAgo.setDate(1);
  sixMonthsAgo.setHours(0, 0, 0, 0);

  const [statusAgg, categoryAgg, departmentAgg, monthlyAgg, resolutionTimeAgg, recentComplaints] =
    await Promise.all([
      Complaint.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Complaint.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
      Complaint.aggregate([
        { $match: { department: { $ne: '' } } },
        {
          $group: {
            _id: '$department',
            total: { $sum: 1 },
            resolved: {
              $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] },
            },
            active: {
              $sum: {
                $cond: [{ $in: ['$status', ['Assigned', 'In Progress']] }, 1, 0],
              },
            },
          },
        },
        { $sort: { total: -1 } },
      ]),
      Complaint.aggregate([
        { $match: { createdAt: { $gte: sixMonthsAgo } } },
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' },
            },
            submitted: { $sum: 1 },
            resolved: {
              $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] },
            },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
      ]),
      Complaint.aggregate([
        { $match: { status: 'Resolved', resolvedAt: { $ne: null } } },
        {
          $project: {
            durationHours: {
              $divide: [{ $subtract: ['$resolvedAt', '$createdAt'] }, 1000 * 60 * 60],
            },
          },
        },
        {
          $group: {
            _id: null,
            avgHours: { $avg: '$durationHours' },
          },
        },
      ]),
      Complaint.find()
        .populate('reportedBy', 'name email')
        .sort({ createdAt: -1 })
        .limit(6),
    ]);

  const statusMap = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  for (const row of statusAgg) {
    if (row._id in statusMap) {
      statusMap[row._id] = row.count;
    }
  }

  const total = Object.values(statusMap).reduce((sum, n) => sum + n, 0);
  const resolved = statusMap.Resolved;
  const avgResolutionHours =
    resolutionTimeAgg.length > 0 && resolutionTimeAgg[0].avgHours != null
      ? Math.round(resolutionTimeAgg[0].avgHours * 10) / 10
      : null;

  const byCategory = CATEGORIES.map((category) => {
    const found = categoryAgg.find((c) => c._id === category);
    return { category, count: found ? found.count : 0 };
  });

  const byStatus = STATUSES.map((status) => ({
    status,
    count: statusMap[status],
  }));

  const byDepartment = departmentAgg.map((d) => ({
    department: d._id,
    total: d.total,
    resolved: d.resolved,
    active: d.active,
  }));

  // Build continuous 6-month series from real DB counts (0 for months without records)
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthlyTrend = [];
  const cursor = new Date(sixMonthsAgo);
  const now = new Date();

  while (
    cursor.getFullYear() < now.getFullYear() ||
    (cursor.getFullYear() === now.getFullYear() && cursor.getMonth() <= now.getMonth())
  ) {
    const year = cursor.getFullYear();
    const monthNum = cursor.getMonth() + 1;
    const match = monthlyAgg.find((m) => m._id.year === year && m._id.month === monthNum);
    monthlyTrend.push({
      label: `${monthNames[cursor.getMonth()]} ${year}`,
      submitted: match ? match.submitted : 0,
      resolved: match ? match.resolved : 0,
    });
    cursor.setMonth(cursor.getMonth() + 1);
  }

  return res.status(200).json({
    success: true,
    stats: {
      overview: {
        total,
        submitted: statusMap.Submitted,
        underReview: statusMap['Under Review'],
        assigned: statusMap.Assigned,
        inProgress: statusMap['In Progress'],
        resolved,
        rejected: statusMap.Rejected,
        open:
          statusMap.Submitted +
          statusMap['Under Review'] +
          statusMap.Assigned +
          statusMap['In Progress'],
        resolutionRate: total > 0 ? Math.round((resolved / total) * 100) : 0,
        avgResolutionHours,
      },
      byCategory,
      byStatus,
      byDepartment,
      monthlyTrend,
      recentComplaints: recentComplaints.map((c) =>
        serializeComplaint(c, null, { includeReporterContact: true })
      ),
    },
  });
}

export async function getAllComplaints(req, res) {
  const search = typeof req.query.search === 'string' ? req.query.search : '';
  const category = typeof req.query.category === 'string' ? req.query.category : '';
  const status = typeof req.query.status === 'string' ? req.query.status : '';
  const department = typeof req.query.department === 'string' ? req.query.department : '';
  const area = typeof req.query.area === 'string' ? req.query.area : '';
  const sort = typeof req.query.sort === 'string' ? req.query.sort : 'newest';
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 15));

  const filter = {};

  if (category && CATEGORIES.includes(String(category))) {
    filter.category = String(category);
  }
  if (status && STATUSES.includes(String(status))) {
    filter.status = String(status);
  }
  if (department && String(department).trim()) {
    filter.department = { $regex: escapeRegex(String(department).trim()), $options: 'i' };
  }
  if (area && String(area).trim()) {
    filter.area = { $regex: escapeRegex(String(area).trim()), $options: 'i' };
  }
  if (search && String(search).trim()) {
    const rx = { $regex: escapeRegex(String(search).trim()), $options: 'i' };
    filter.$or = [
      { title: rx },
      { description: rx },
      { area: rx },
      { address: rx },
      { department: rx },
    ];
  }

  const sortMap = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    upvotes: { upvoteCount: -1, createdAt: -1 },
  };
  const sortOption = sortMap[sort] || sortMap.newest;

  const [complaints, total] = await Promise.all([
    Complaint.find(filter)
      .populate('reportedBy', 'name email')
      .sort(sortOption)
      .skip((page - 1) * limit)
      .limit(limit),
    Complaint.countDocuments(filter),
  ]);

  return res.status(200).json({
    success: true,
    complaints: complaints.map((c) =>
      serializeComplaint(c, req.user, { includeReporterContact: true })
    ),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
}

export async function updateComplaintStatus(req, res, next) {
  const { status: nextStatus, department, resolutionNotes, rejectionReason, note } =
    req.validatedBody;

  const complaint = await Complaint.findById(req.params.id).populate('reportedBy', 'name email');
  if (!complaint) {
    return next(new AppError('Complaint not found.', 404));
  }

  if (!isValidStatusTransition(complaint.status, nextStatus)) {
    const allowed = getAllowedNextStatuses(complaint.status);
    const allowedText =
      allowed.length > 0 ? `Allowed next statuses: ${allowed.join(', ')}.` : 'This complaint is in a terminal state and cannot transition further.';
    return next(
      new AppError(
        `Invalid status transition from "${complaint.status}" to "${nextStatus}". ${allowedText}`,
        400
      )
    );
  }

  if (nextStatus === 'Assigned') {
    const effectiveDepartment = department || complaint.department;
    if (!effectiveDepartment) {
      return next(
        new AppError('A department must be assigned before moving a complaint to "Assigned".', 400)
      );
    }
    complaint.department = effectiveDepartment;
  } else if (department) {
    complaint.department = department;
  }

  if (nextStatus === 'Rejected') {
    complaint.rejectionReason = rejectionReason;
  }

  if (resolutionNotes !== undefined && resolutionNotes !== '') {
    complaint.resolutionNotes = resolutionNotes;
  }

  if (nextStatus === 'Resolved') {
    complaint.resolvedAt = new Date();
  }

  complaint.status = nextStatus;

  const historyNote =
    note ||
    (nextStatus === 'Rejected'
      ? `Rejected: ${rejectionReason}`
      : resolutionNotes || `Status updated to ${nextStatus}.`);

  complaint.statusHistory.push({
    status: nextStatus,
    note: historyNote,
    department: complaint.department,
    updatedBy: req.user._id,
    updatedByName: req.user.name,
    updatedByRole: ROLES.ADMIN,
    updatedAt: new Date(),
  });

  await complaint.save();

  return res.status(200).json({
    success: true,
    message: `Complaint status updated to "${nextStatus}".`,
    complaint: serializeComplaint(complaint, req.user, { includeReporterContact: true }),
  });
}

export async function assignDepartment(req, res, next) {
  const { department, note } = req.validatedBody;

  const complaint = await Complaint.findById(req.params.id).populate('reportedBy', 'name email');
  if (!complaint) {
    return next(new AppError('Complaint not found.', 404));
  }

  if (complaint.status === 'Resolved' || complaint.status === 'Rejected') {
    return next(
      new AppError(`Cannot reassign department for a ${complaint.status.toLowerCase()} complaint.`, 400)
    );
  }

  complaint.department = department;

  // Automatically transition from Submitted or Under Review to Assigned
  if (complaint.status === 'Submitted' || complaint.status === 'Under Review') {
    complaint.status = 'Assigned';
  }

  complaint.statusHistory.push({
    status: complaint.status,
    note: note || `Assigned to ${department}.`,
    department,
    updatedBy: req.user._id,
    updatedByName: req.user.name,
    updatedByRole: ROLES.ADMIN,
    updatedAt: new Date(),
  });

  await complaint.save();

  return res.status(200).json({
    success: true,
    message: `Assigned to ${department}.`,
    complaint: serializeComplaint(complaint, req.user, { includeReporterContact: true }),
  });
}
