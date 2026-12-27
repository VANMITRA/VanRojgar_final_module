import { Router } from 'express';
import { OrderController } from '../controllers/order.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { idempotencyMiddleware } from '../middleware/idempotency.js';
import { validate } from '../middleware/validate.js';
import { dispatchSchema } from '../validators/shipment.schema.js';
import { reportPaymentSchema } from '../validators/payment.schema.js';

export const orderRouter = Router();

orderRouter.get('/', authenticate, OrderController.getOrders);
orderRouter.get('/payment-options', authenticate, OrderController.paymentOptions);
orderRouter.get('/:id', authenticate, OrderController.getOrderById);
orderRouter.post('/:id/dispatch', authenticate, validate(dispatchSchema), OrderController.dispatch);
orderRouter.get('/:id/tracking', authenticate, OrderController.tracking);
orderRouter.post('/:id/handover', authenticate, OrderController.confirmHandover);
orderRouter.post('/:id/confirm-received', authenticate, idempotencyMiddleware(), OrderController.confirmReceived);
orderRouter.post('/:id/cancel', authenticate, OrderController.cancelOrder);
orderRouter.get('/:id/payment/upi-link', authenticate, OrderController.upiLink);
orderRouter.post('/:id/payment/report', authenticate, validate(reportPaymentSchema), OrderController.reportPayment);
orderRouter.post('/:id/payment/confirm', authenticate, OrderController.confirmPayment);
orderRouter.post('/:id/payment/cash-received', authenticate, OrderController.cashReceived);
