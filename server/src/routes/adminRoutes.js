import { Router } from 'express';
import {
  getDashboardStats,
  getAllComplaints,
  updateComplaintStatus,
  assignDepartment,
} from '../controllers/adminController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';
import { ROLES } from '../config/constants.js';
import {
  validateObjectIdParam,
  validateAdminStatusUpdate,
  validateAssignDepartment,
} from '../validators/complaintValidator.js';

const router = Router();

// Every admin endpoint requires valid authentication AND admin role
router.use(protect, authorizeRoles(ROLES.ADMIN));

router.get('/stats', getDashboardStats);
router.get('/complaints', getAllComplaints);
router.patch(
  '/complaints/:id/status',
  validateObjectIdParam('id'),
  validateAdminStatusUpdate,
  updateComplaintStatus
);
router.patch(
  '/complaints/:id/assign',
  validateObjectIdParam('id'),
  validateAssignDepartment,
  assignDepartment
);

export default router;
