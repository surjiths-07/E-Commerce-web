import { Router } from 'express';
import * as cartController from '../controllers/cart.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { addToCartSchema, updateCartItemSchema } from '../validators/cart.validator';

const router = Router();

router.use(requireAuth);

router.get('/', cartController.getCart);
router.post('/', validate(addToCartSchema), cartController.addToCart);
router.put('/:id', validate(updateCartItemSchema), cartController.updateItem);
router.delete('/:id', cartController.removeItem);

export default router;
