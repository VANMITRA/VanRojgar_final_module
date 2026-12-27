import { Router } from 'express';
import { z } from 'zod';
import { successEnvelope } from '../core/serializers.js';
import { VerificationService } from '../services/verification.service.js';
import { AdminController } from '../controllers/admin.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import {
  verifyGramSabhaSchema,
  reviewPartnerSchema,
  createRestrictedItemSchema
} from '../validators/admin.schema.js';
import { updateListingStatusSchema } from '../validators/listing.schema.js';

export const adminRouter = Router();

// Restricted strictly to 'team' role
adminRouter.use(authenticate, authorize('team'));

adminRouter.get('/analytics', AdminController.analytics);
adminRouter.get('/gramsabhas', AdminController.listPendingGramSabhas);
adminRouter.patch('/gramsabhas/:id/verification', validate(verifyGramSabhaSchema), AdminController.verifyGramSabha);

adminRouter.get('/delivery-partners', AdminController.listPendingPartners);
adminRouter.patch('/delivery-partners/:id/approval', validate(reviewPartnerSchema), AdminController.reviewPartner);

adminRouter.post('/restricted-items', validate(createRestrictedItemSchema), AdminController.createRestrictedItem);
adminRouter.patch('/listings/:id/status', validate(updateListingStatusSchema), AdminController.updateListingStatus);

// Seller identity reviews: name differences, expired certificate, or the route without Aadhaar
adminRouter.get('/seller-verifications', async (req, res, next) => {
  try {
    res.json(successEnvelope(await VerificationService.listForReview()));
  } catch (err) {
    next(err);
  }
});
adminRouter.patch('/seller-verifications/:id', validate(z.object({ approve: z.boolean() })), async (req, res, next) => {
  try {
    res.json(successEnvelope(await VerificationService.review(req.user._id, req.params.id, req.body.approve)));
  } catch (err) {
    next(err);
  }
});
