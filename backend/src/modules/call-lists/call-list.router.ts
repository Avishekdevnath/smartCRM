import { Router } from 'express';
import * as callListController from './call-list.controller';
import { zodValidator } from '../../middleware/validate';
import { authGuard } from '../../middleware/auth-guard';
import {
  CreateCallListSchema,
  UpdateCallListSchema,
  AddCallListItemsSchema,
  AssignCallListItemsSchema,
  UpdateCallListItemSchema,
} from './call-list.schemas';

const router = Router();

/**
 * @openapi
 * /call-lists:
 *   post:
 *     summary: Create a call list
 *     tags: [Call Lists]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - groupId
 *               - name
 *               - source
 *             properties:
 *               groupId:
 *                 type: string
 *               name:
 *                 type: string
 *               source:
 *                 type: string
 *                 enum: [IMPORT, FILTER, MANUAL]
 *               meta:
 *                 type: object
 *     responses:
 *       201:
 *         description: Call list created
 */
router.post(
  '/',
  authGuard,
  zodValidator(CreateCallListSchema),
  callListController.createCallList
);

/**
 * @openapi
 * /call-lists:
 *   get:
 *     summary: List call lists
 *     tags: [Call Lists]
 *     parameters:
 *       - in: query
 *         name: groupId
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of call lists
 */
router.get('/', authGuard, callListController.listCallLists);

/**
 * @openapi
 * /call-lists/{listId}:
 *   get:
 *     summary: Get call list details
 *     tags: [Call Lists]
 *     parameters:
 *       - in: path
 *         name: listId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Call list details
 */
router.get('/:listId', authGuard, callListController.getCallList);

/**
 * @openapi
 * /call-lists/{listId}:
 *   patch:
 *     summary: Update a call list
 *     tags: [Call Lists]
 *     parameters:
 *       - in: path
 *         name: listId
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
 *               meta:
 *                 type: object
 *     responses:
 *       200:
 *         description: Call list updated
 */
router.patch(
  '/:listId',
  authGuard,
  zodValidator(UpdateCallListSchema),
  callListController.updateCallList
);

/**
 * @openapi
 * /call-lists/{listId}:
 *   delete:
 *     summary: Delete a call list
 *     tags: [Call Lists]
 *     parameters:
 *       - in: path
 *         name: listId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Call list deleted
 */
router.delete('/:listId', authGuard, callListController.deleteCallList);

/**
 * @openapi
 * /call-lists/{listId}/items:
 *   post:
 *     summary: Add students to call list (bulk)
 *     tags: [Call Lists]
 *     parameters:
 *       - in: path
 *         name: listId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - studentIds
 *             properties:
 *               studentIds:
 *                 type: array
 *                 items:
 *                   type: string
 *     responses:
 *       201:
 *         description: Items added
 */
router.post(
  '/:listId/items',
  authGuard,
  zodValidator(AddCallListItemsSchema),
  callListController.addCallListItems
);

/**
 * @openapi
 * /call-lists/{listId}/items:
 *   get:
 *     summary: List call list items
 *     tags: [Call Lists]
 *     parameters:
 *       - in: path
 *         name: listId
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *       - in: query
 *         name: size
 *         schema:
 *           type: integer
 *       - in: query
 *         name: state
 *         schema:
 *           type: string
 *           enum: [QUEUED, CALLING, DONE, SKIPPED]
 *       - in: query
 *         name: assignedTo
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Paginated list of items
 */
router.get('/:listId/items', authGuard, callListController.listCallListItems);

/**
 * @openapi
 * /call-lists/{listId}/items/assign:
 *   patch:
 *     summary: Assign call list items (bulk)
 *     tags: [Call Lists]
 *     parameters:
 *       - in: path
 *         name: listId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - itemIds
 *             properties:
 *               itemIds:
 *                 type: array
 *                 items:
 *                   type: string
 *               assignedTo:
 *                 type: string
 *     responses:
 *       200:
 *         description: Items assigned
 */
router.patch(
  '/:listId/items/assign',
  authGuard,
  zodValidator(AssignCallListItemsSchema),
  callListController.assignCallListItems
);

export default router;

// Separate router for call list items (mounted at /call-list-items)
export const callListItemRouter = Router();

/**
 * @openapi
 * /call-list-items/{itemId}:
 *   patch:
 *     summary: Update a call list item
 *     tags: [Call Lists]
 *     parameters:
 *       - in: path
 *         name: itemId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               state:
 *                 type: string
 *                 enum: [QUEUED, CALLING, DONE, SKIPPED]
 *               priority:
 *                 type: integer
 *               custom:
 *                 type: object
 *     responses:
 *       200:
 *         description: Item updated
 */
callListItemRouter.patch(
  '/:itemId',
  authGuard,
  zodValidator(UpdateCallListItemSchema),
  callListController.updateCallListItem
);

