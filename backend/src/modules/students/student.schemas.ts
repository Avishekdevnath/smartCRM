import { z } from 'zod';

export const CreateStudentSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address').optional(),
  tags: z.array(z.string()).optional().default([]),
  phones: z
    .array(
      z.object({
        phone: z.string().min(1, 'Phone number is required'),
        isPrimary: z.boolean().optional().default(false),
      })
    )
    .optional()
    .default([]),
});

export const UpdateStudentSchema = z.object({
  name: z.string().min(2).optional(),
  email: z.string().email().optional().nullable(),
  tags: z.array(z.string()).optional(),
});

export const ListStudentsSchema = z.object({
  page: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 1)),
  size: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 20)),
  q: z.string().optional(), // Search query (name/phone/email)
  groupId: z.string().optional(),
  courseId: z.string().optional(),
  moduleId: z.string().optional(),
  status: z.enum(['NEW', 'IN_PROGRESS', 'FOLLOW_UP', 'CONVERTED', 'LOST']).optional(),
});

export const AddPhoneSchema = z.object({
  phone: z.string().min(1, 'Phone number is required'),
  isPrimary: z.boolean().optional().default(false),
});

export type CreateStudentInput = z.infer<typeof CreateStudentSchema>;
export type UpdateStudentInput = z.infer<typeof UpdateStudentSchema>;
export type ListStudentsInput = z.infer<typeof ListStudentsSchema>;
export type AddPhoneInput = z.infer<typeof AddPhoneSchema>;

