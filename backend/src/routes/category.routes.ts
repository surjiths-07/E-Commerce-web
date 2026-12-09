import { Router } from 'express';
import * as categoryController from '../controllers/category.controller';
import { requireAdmin, requireAuth } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import {
  createCategorySchema,
  updateCategorySchema,
} from '../validators/category.validator';

const router = Router();

router.get('/', categoryController.list);
router.post(
  '/',
  requireAuth,
  requireAdmin,
  validate(createCategorySchema),
  categoryController.create
);
router.put(
  '/:id',
  requireAuth,
  requireAdmin,
  validate(updateCategorySchema),
  categoryController.update
);
router.delete('/:id', requireAuth, requireAdmin, categoryController.remove);

export default router;
