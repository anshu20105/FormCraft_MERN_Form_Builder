import express from 'express';
import {
  getForms,
  createForm,
  getFormById,
  updateForm,
  updateFormStatus,
  deleteForm
} from '../controllers/formController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/', getForms);
router.post('/', createForm);
router.get('/:id', getFormById);
router.put('/:id', updateForm);
router.patch('/:id/publish', updateFormStatus);
router.delete('/:id', deleteForm);

export default router;
