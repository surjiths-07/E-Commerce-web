import { Router } from 'express';
import * as orderController from '../controllers/order.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { createOrderSchema, updateOrderStatusSchema } from '../validators/order.validator';

const router = Router();

router.use(requireAuth);

router.post('/', validate(createOrderSchema), orderController.create);
router.get('/', orderController.listMine);
router.get('/:id', orderController.getOne);
router.put('/:id/status', validate(updateOrderStatusSchema), orderController.updateStatus);

export default router;
