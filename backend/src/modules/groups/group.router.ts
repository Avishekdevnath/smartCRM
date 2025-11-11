import { Router } from 'express';
import * as groupController from './group.controller';
import { zodValidator } from '../../middleware/validate';
import { authGuard } from '../../middleware/auth-guard';
import { CreateGroupSchema, UpdateGroupSchema } from './group.schemas';

const router = Router();

/**
 * @openapi
 * /groups:
 *   post:
 *     summary: Create a new group
 *     tags: [Groups]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *             properties:
 *               name:
 *                 type: string
 *               isActive:
 *                 type: boolean
 *     responses:
 *       201:
 *         description: Group created
 */
router.post(
  '/',
  authGuard,
  zodValidator(CreateGroupSchema),
  groupController.createGroup
);

/**
 * @openapi
 * /groups:
 *   get:
 *     summary: List all groups (filtered by user access)
 *     tags: [Groups]
 *     responses:
 *       200:
 *         description: List of groups
 */
router.get('/', authGuard, groupController.listGroups);

/**
 * @openapi
 * /groups/{groupId}:
 *   get:
 *     summary: Get group details
 *     tags: [Groups]
 *     parameters:
 *       - in: path
 *         name: groupId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Group details
 */
router.get('/:groupId', authGuard, groupController.getGroup);

/**
 * @openapi
 * /groups/{groupId}:
 *   patch:
 *     summary: Update a group
 *     tags: [Groups]
 *     parameters:
 *       - in: path
 *         name: groupId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               isActive:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Group updated
 */
router.patch(
  '/:groupId',
  authGuard,
  zodValidator(UpdateGroupSchema),
  groupController.updateGroup
);

/**
 * @openapi
 * /groups/{groupId}:
 *   delete:
 *     summary: Delete a group (admins only, soft delete if has data)
 *     tags: [Groups]
 *     parameters:
 *       - in: path
 *         name: groupId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Group deleted or deactivated
 */
router.delete('/:groupId', authGuard, groupController.deleteGroup);

export default router;

