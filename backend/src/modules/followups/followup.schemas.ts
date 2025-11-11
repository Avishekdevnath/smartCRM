import { z } from 'zod';

export const CreateFollowupSchema = z.object({
  studentId: z.string().min(1, 'Student ID is required'),
  groupId: z.string().min(1, 'Group ID is required'),
  assignedTo: z.string().optional(), // Member ID
  dueAt: z.string().datetime('Invalid date format'), // ISO datetime string
  notes: z.string().optional(),
});

export const UpdateFollowupSchema = z.object({
  assignedTo: z.string().optional(),
  dueAt: z.string().datetime().optional(),
  status: z.enum(['PENDING', 'DONE', 'SKIPPED']).optional(),
  notes: z.string().optional(),
});

export const ListFollowupsSchema = z.object({
  page: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 1)),
  size: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 20)),
  status: z.enum(['PENDING', 'DONE', 'SKIPPED']).optional(),
  assignedTo: z.string().optional(), // Member ID
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
});

export type CreateFollowupInput = z.infer<typeof CreateFollowupSchema>;
export type UpdateFollowupInput = z.infer<typeof UpdateFollowupSchema>;
export type ListFollowupsInput = z.infer<typeof ListFollowupsSchema>;

