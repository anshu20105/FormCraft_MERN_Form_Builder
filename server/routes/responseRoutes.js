import express from 'express';
import {
  getResponses,
  deleteResponse,
  exportResponsesCsv,
  getAnalytics
} from '../controllers/responseController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/:formId/responses', getResponses);
router.delete('/:formId/responses/:responseId', deleteResponse);
router.get('/:formId/export', exportResponsesCsv);
router.get('/:formId/analytics', getAnalytics);

export default router;
