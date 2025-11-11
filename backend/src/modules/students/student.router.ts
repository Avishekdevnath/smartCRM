import { Router } from 'express';
import * as studentController from './student.controller';
import { zodValidator } from '../../middleware/validate';
import { authGuard } from '../../middleware/auth-guard';
import {
  CreateStudentSchema,
  UpdateStudentSchema,
  AddPhoneSchema,
} from './student.schemas';

const router = Router();

/**
 * @openapi
 * /students:
 *   post:
 *     summary: Create a new student
 *     tags: [Students]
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
 *               email:
 *                 type: string
 *                 format: email
 *               tags:
 *                 type: array
 *                 items:
 *                   type: string
 *               phones:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     phone:
 *                       type: string
 *                     isPrimary:
 *                       type: boolean
 *     responses:
 *       201:
 *         description: Student created
 */
router.post(
  '/',
  authGuard,
  zodValidator(CreateStudentSchema),
  studentController.createStudent
);

/**
 * @openapi
 * /students:
 *   get:
 *     summary: Search and list students
 *     tags: [Students]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *       - in: query
 *         name: size
 *         schema:
 *           type: integer
 *       - in: query
 *         name: q
 *         schema:
 *           type: string
 *         description: Search query (name, email, phone)
 *       - in: query
 *         name: groupId
 *         schema:
 *           type: string
 *       - in: query
 *         name: courseId
 *         schema:
 *           type: string
 *       - in: query
 *         name: moduleId
 *         schema:
 *           type: string
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [NEW, IN_PROGRESS, FOLLOW_UP, CONVERTED, LOST]
 *     responses:
 *       200:
 *         description: Paginated list of students
 */
router.get('/', authGuard, studentController.listStudents);

/**
 * @openapi
 * /students/{studentId}:
 *   get:
 *     summary: Get student profile with timeline
 *     tags: [Students]
 *     parameters:
 *       - in: path
 *         name: studentId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Student profile
 */
router.get('/:studentId', authGuard, studentController.getStudent);

/**
 * @openapi
 * /students/{studentId}:
 *   patch:
 *     summary: Update student
 *     tags: [Students]
 *     parameters:
 *       - in: path
 *         name: studentId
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
 *               email:
 *                 type: string
 *                 format: email
 *               tags:
 *                 type: array
 *                 items:
 *                   type: string
 *     responses:
 *       200:
 *         description: Student updated
 */
router.patch(
  '/:studentId',
  authGuard,
  zodValidator(UpdateStudentSchema),
  studentController.updateStudent
);

/**
 * @openapi
 * /students/{studentId}:
 *   delete:
 *     summary: Soft delete a student
 *     tags: [Students]
 *     parameters:
 *       - in: path
 *         name: studentId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Student deleted
 */
router.delete('/:studentId', authGuard, studentController.deleteStudent);

/**
 * @openapi
 * /students/{studentId}/phones:
 *   post:
 *     summary: Add phone to student
 *     tags: [Students]
 *     parameters:
 *       - in: path
 *         name: studentId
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
 *               - phone
 *             properties:
 *               phone:
 *                 type: string
 *               isPrimary:
 *                 type: boolean
 *     responses:
 *       201:
 *         description: Phone added
 */
router.post(
  '/:studentId/phones',
  authGuard,
  zodValidator(AddPhoneSchema),
  studentController.addPhone
);

/**
 * @openapi
 * /students/{studentId}/phones/{phoneId}:
 *   delete:
 *     summary: Remove phone from student
 *     tags: [Students]
 *     parameters:
 *       - in: path
 *         name: studentId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: phoneId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Phone removed
 */
router.delete(
  '/:studentId/phones/:phoneId',
  authGuard,
  studentController.removePhone
);

export default router;

