import { Response } from 'express';
import { AuthRequest } from '../../middleware/auth-guard';
import { asyncHandler } from '../../middleware/error-handler';
import * as studentService from './student.service';

export const createStudent = asyncHandler(async (req: AuthRequest, res: Response) => {
  const result = await studentService.createStudent(
    req.user!.workspaceId!,
    req.validatedData!
  );
  res.status(201).json(result);
});

export const listStudents = asyncHandler(async (req: AuthRequest, res: Response) => {
  const result = await studentService.listStudents(
    req.user!.workspaceId!,
    req.user!.sub,
    req.query as any
  );
  res.json(result);
});

export const getStudent = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { studentId } = req.params;
  const student = await studentService.getStudent(studentId, req.user!.workspaceId!);
  res.json(student);
});

export const updateStudent = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { studentId } = req.params;
  const result = await studentService.updateStudent(
    studentId,
    req.user!.workspaceId!,
    req.validatedData!
  );
  res.json(result);
});

export const deleteStudent = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { studentId } = req.params;
  const result = await studentService.deleteStudent(studentId, req.user!.workspaceId!);
  res.json(result);
});

export const addPhone = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { studentId } = req.params;
  const result = await studentService.addPhone(
    studentId,
    req.user!.workspaceId!,
    req.validatedData!
  );
  res.status(201).json(result);
});

export const removePhone = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { studentId, phoneId } = req.params;
  const result = await studentService.removePhone(
    studentId,
    req.user!.workspaceId!,
    phoneId
  );
  res.json(result);
});

