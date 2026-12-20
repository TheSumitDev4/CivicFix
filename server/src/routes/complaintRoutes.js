import { Router } from 'express';
import {
  getPublicStats,
  getPublicComplaints,
  getMyComplaints,
  getComplaintById,
  createComplaint,
  updateComplaint,
  deleteComplaint,
  upvoteComplaint,
  removeUpvote,
} from '../controllers/complaintController.js';
import { protect, optionalAuth } from '../middleware/authMiddleware.js';
import { uploadComplaintImage } from '../middleware/uploadMiddleware.js';
import {
  validateObjectIdParam,
  validateCreateComplaint,
  validateUpdateComplaint,
} from '../validators/complaintValidator.js';

const router = Router();

// Static routes before parameterized :id routes
router.get('/stats/public', getPublicStats);
router.get('/my', protect, getMyComplaints);

router.get('/', optionalAuth, getPublicComplaints);
router.post('/', protect, uploadComplaintImage, validateCreateComplaint, createComplaint);

router.get('/:id', optionalAuth, validateObjectIdParam('id'), getComplaintById);
router.put(
  '/:id',
  protect,
  validateObjectIdParam('id'),
  uploadComplaintImage,
  validateUpdateComplaint,
  updateComplaint
);
router.delete('/:id', protect, validateObjectIdParam('id'), deleteComplaint);

router.post('/:id/upvote', protect, validateObjectIdParam('id'), upvoteComplaint);
router.delete('/:id/upvote', protect, validateObjectIdParam('id'), removeUpvote);

export default router;
