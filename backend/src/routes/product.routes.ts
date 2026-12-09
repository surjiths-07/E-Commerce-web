import { Router } from 'express';
import * as productController from '../controllers/product.controller';
import { optionalAuth, requireAdmin, requireAuth } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import {
  createProductSchema,
  updateProductSchema,
} from '../validators/product.validator';

const router = Router();

router.get('/', optionalAuth, productController.list);
router.get('/:id', optionalAuth, productController.getOne);
router.post(
  '/',
  requireAuth,
  requireAdmin,
  validate(createProductSchema),
  productController.create
);
router.put(
  '/:id',
  requireAuth,
  requireAdmin,
  validate(updateProductSchema),
  productController.update
);
router.delete('/:id', requireAuth, requireAdmin, productController.remove);

export default router;
