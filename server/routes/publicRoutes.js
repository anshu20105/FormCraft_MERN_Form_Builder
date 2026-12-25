import express from 'express';
import { getPublicForm, submitResponse } from '../controllers/publicController.js';

const router = express.Router();

router.get('/:publicId', getPublicForm);
router.post('/:publicId/responses', submitResponse);

export default router;
