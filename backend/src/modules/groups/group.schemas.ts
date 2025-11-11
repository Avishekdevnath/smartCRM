import { z } from 'zod';

export const CreateGroupSchema = z.object({
  name: z.string().min(2, 'Group name must be at least 2 characters'),
  isActive: z.boolean().optional().default(true),
});

export const UpdateGroupSchema = z.object({
  name: z.string().min(2).optional(),
  isActive: z.boolean().optional(),
});

export type CreateGroupInput = z.infer<typeof CreateGroupSchema>;
export type UpdateGroupInput = z.infer<typeof UpdateGroupSchema>;

