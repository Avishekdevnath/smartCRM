import { Router } from 'express';
import * as followupController from './followup.controller';
import { zodValidator } from '../../middleware/validate';
import { authGuard } from '../../middleware/auth-guard';
import { CreateFollowupSchema, UpdateFollowupSchema, ListFollowupsSchema } from './followup.schemas';

const router = Router();

/**
 * @openapi
 * /followups:
 *   post:
 *     summary: Create a follow-up (sends immediate email)
 *     tags: [Follow-ups]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - studentId
 *               - groupId
 *               - dueAt
 *             properties:
 *               studentId:
 *                 type: string
 *               groupId:
 *                 type: string
 *               assignedTo:
 *                 type: string
 *               dueAt:
 *                 type: string
 *                 format: date-time
 *               notes:
 *                 type: string
 *     responses:
 *       201:
 *         description: Follow-up created
 */
router.post(
  '/',
  authGuard,
  zodValidator(CreateFollowupSchema),
  followupController.createFollowup
);

/**
 * @openapi
 * /followups/{followupId}:
 *   get:
 *     summary: Get follow-up details
 *     tags: [Follow-ups]
 *     parameters:
 *       - in: path
 *         name: followupId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Follow-up details
 */
router.get(
  '/:followupId',
  authGuard,
  followupController.getFollowup
);

/**
 * @openapi
 * /followups/{followupId}:
 *   patch:
 *     summary: Update follow-up status/notes/assignee
 *     tags: [Follow-ups]
 *     parameters:
 *       - in: path
 *         name: followupId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               assignedTo:
 *                 type: string
 *               dueAt:
 *                 type: string
 *                 format: date-time
 *               status:
 *                 type: string
 *                 enum: [PENDING, DONE, SKIPPED]
 *               notes:
 *                 type: string
 *     responses:
 *       200:
 *         description: Follow-up updated
 */
router.patch(
  '/:followupId',
  authGuard,
  zodValidator(UpdateFollowupSchema),
  followupController.updateFollowup
);

/**
 * @openapi
 * /followups/{followupId}:
 *   delete:
 *     summary: Delete a follow-up
 *     tags: [Follow-ups]
 *     parameters:
 *       - in: path
 *         name: followupId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Follow-up deleted
 */
router.delete(
  '/:followupId',
  authGuard,
  followupController.deleteFollowup
);

export default router;

// Separate router for nested routes
export const groupFollowupRouter = Router();
groupFollowupRouter.get(
  '/:groupId/followups',
  authGuard,
  followupController.listGroupFollowups
);

