import { z } from 'zod';

export const CreateCallListSchema = z.object({
  groupId: z.string().min(1, 'Group ID is required'),
  name: z.string().min(2, 'Name must be at least 2 characters'),
  source: z.enum(['IMPORT', 'FILTER', 'MANUAL']),
  meta: z.record(z.string(), z.any()).optional(), // Custom fields configuration (JSON)
});

export const UpdateCallListSchema = z.object({
  name: z.string().min(2).optional(),
  meta: z.record(z.string(), z.any()).optional(),
});

export const AddCallListItemsSchema = z.object({
  studentIds: z.array(z.string()).min(1, 'At least one student ID is required'),
});

export const AssignCallListItemsSchema = z.object({
  itemIds: z.array(z.string()).min(1, 'At least one item ID is required'),
  assignedTo: z.string().optional(), // If not provided, assign to current user
});

export const UpdateCallListItemSchema = z.object({
  state: z.enum(['QUEUED', 'CALLING', 'DONE', 'SKIPPED']).optional(),
  priority: z.number().int().min(0).max(100).optional(),
  custom: z.record(z.string(), z.any()).optional(), // Custom field values (JSON)
});

export const ListCallListItemsSchema = z.object({
  page: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 1)),
  size: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 20)),
  state: z.enum(['QUEUED', 'CALLING', 'DONE', 'SKIPPED']).optional(),
  assignedTo: z.string().optional(),
});

export type CreateCallListInput = z.infer<typeof CreateCallListSchema>;
export type UpdateCallListInput = z.infer<typeof UpdateCallListSchema>;
export type AddCallListItemsInput = z.infer<typeof AddCallListItemsSchema>;
export type AssignCallListItemsInput = z.infer<typeof AssignCallListItemsSchema>;
export type UpdateCallListItemInput = z.infer<typeof UpdateCallListItemSchema>;
export type ListCallListItemsInput = z.infer<typeof ListCallListItemsSchema>;

