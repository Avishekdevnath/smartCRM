import { prisma } from '../../db/client';
import { AppError } from '../../middleware/error-handler';
import { logger } from '../../config/logger';
import { sendFollowupAssignmentEmail } from '../emails/email.service';
import { CreateFollowupInput, UpdateFollowupInput, ListFollowupsInput } from './followup.schemas';

/**
 * Create a new follow-up (with immediate email notification)
 */
const verifyStudent = async (studentId: string, workspaceId: string) => {
  const student = await prisma.student.findFirst({
    where: { id: studentId, workspaceId, isDeleted: false },
    include: { phones: { where: { isPrimary: true }, take: 1 } },
  });
  if (!student) throw new AppError(404, 'Student not found');
  return student;
};

const verifyGroup = async (groupId: string, workspaceId: string) => {
  const group = await prisma.group.findFirst({
    where: { id: groupId, workspaceId, isActive: true },
  });
  if (!group) throw new AppError(404, 'Group not found');
  return group;
};

const verifyGroupAccess = async (groupId: string, workspaceId: string, userId: string) => {
  const membership = await prisma.workspaceMember.findFirst({
    where: { userId, workspaceId },
    include: { groupAccess: { where: { groupId } } },
  });

  if (!membership || (membership.role !== 'ADMIN' && membership.groupAccess.length === 0)) {
    throw new AppError(403, 'Access denied');
  }
  return membership;
};

export const createFollowup = async (
  workspaceId: string,
  userId: string,
  data: CreateFollowupInput
) => {
  const student = await verifyStudent(data.studentId, workspaceId);
  await verifyGroup(data.groupId, workspaceId);
  await verifyGroupAccess(data.groupId, workspaceId, userId);

  if (data.assignedTo) {
    const assignee = await prisma.workspaceMember.findFirst({
      where: { id: data.assignedTo, workspaceId },
    });
    if (!assignee) throw new AppError(404, 'Assigned member not found');
  }

  const followup = await prisma.followup.create({
    data: {
      workspaceId,
      studentId: data.studentId,
      groupId: data.groupId,
      createdBy: userId,
      assignedTo: data.assignedTo,
      dueAt: new Date(data.dueAt),
      status: 'PENDING',
      notes: data.notes,
    },
    include: {
      student: {
        select: {
          id: true,
          name: true,
          email: true,
          phones: { select: { phone: true, isPrimary: true } },
        },
      },
      group: { select: { id: true, name: true } },
      creator: { select: { id: true, name: true, email: true } },
      assignee: {
        include: { user: { select: { id: true, name: true, email: true } } },
      },
    },
  });

  if (data.assignedTo && followup.assignee) {
    try {
      await sendFollowupAssignmentEmail(followup.id);
    } catch (error) {
      // Log error but don't fail follow-up creation
      logger.error({ error }, 'Failed to send follow-up email');
    }
  }

  return followup;
};

/**
 * List follow-ups for a group
 */
export const listGroupFollowups = async (
  workspaceId: string,
  groupId: string,
  userId: string,
  options: ListFollowupsInput
) => {
  // Verify group belongs to workspace
  const group = await prisma.group.findFirst({
    where: {
      id: groupId,
      workspaceId,
      isActive: true,
    },
  });

  if (!group) {
    throw new AppError(404, 'Group not found');
  }

  // Verify user has access to this group
  const membership = await prisma.workspaceMember.findFirst({
    where: {
      userId,
      workspaceId,
    },
    include: {
      groupAccess: {
        where: { groupId },
      },
    },
  });

  if (!membership) {
    throw new AppError(403, 'Access denied');
  }

  if (membership.role !== 'ADMIN' && membership.groupAccess.length === 0) {
    throw new AppError(403, 'Access denied to this group');
  }

  // Build where clause
  const where: any = {
    workspaceId,
    groupId,
  };

  if (options.status) {
    where.status = options.status;
  }

  if (options.assignedTo) {
    where.assignedTo = options.assignedTo;
  }

  if (options.startDate || options.endDate) {
    where.dueAt = {};
    if (options.startDate) {
      where.dueAt.gte = new Date(options.startDate);
    }
    if (options.endDate) {
      where.dueAt.lte = new Date(options.endDate);
    }
  }

  // Calculate pagination
  const page = options.page || 1;
  const size = Math.min(options.size || 20, 100);
  const skip = (page - 1) * size;

  // Get follow-ups with pagination
  const [followups, total] = await Promise.all([
    prisma.followup.findMany({
      where,
      include: {
        student: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        creator: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        assignee: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
      },
      orderBy: {
        dueAt: 'asc', // Show earliest due first
      },
      skip,
      take: size,
    }),
    prisma.followup.count({ where }),
  ]);

  // Mark overdue follow-ups
  const now = new Date();
  const followupsWithOverdue = followups.map((f) => ({
    ...f,
    isOverdue: f.status === 'PENDING' && f.dueAt < now,
  }));

  return {
    followups: followupsWithOverdue,
    pagination: {
      page,
      size,
      total,
      totalPages: Math.ceil(total / size),
    },
  };
};

/**
 * Get follow-up by ID
 */
export const getFollowup = async (followupId: string, workspaceId: string) => {
  const followup = await prisma.followup.findFirst({
    where: {
      id: followupId,
      workspaceId,
    },
    include: {
      student: {
        select: {
          id: true,
          name: true,
          email: true,
          phones: {
            select: {
              phone: true,
              isPrimary: true,
            },
          },
        },
      },
      group: {
        select: {
          id: true,
          name: true,
        },
      },
      creator: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      assignee: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      },
    },
  });

  if (!followup) {
    throw new AppError(404, 'Follow-up not found');
  }

  const now = new Date();
  return {
    ...followup,
    isOverdue: followup.status === 'PENDING' && followup.dueAt < now,
  };
};

/**
 * Update a follow-up
 */
export const updateFollowup = async (
  followupId: string,
  workspaceId: string,
  userId: string,
  data: UpdateFollowupInput
) => {
  const followup = await prisma.followup.findFirst({
    where: {
      id: followupId,
      workspaceId,
    },
  });

  if (!followup) {
    throw new AppError(404, 'Follow-up not found');
  }

  // Verify user has permission (creator, assignee, or admin)
  const membership = await prisma.workspaceMember.findFirst({
    where: {
      userId,
      workspaceId,
    },
  });

  const canUpdate =
    followup.createdBy === userId ||
    followup.assignedTo === userId ||
    membership?.role === 'ADMIN';

  if (!canUpdate) {
    throw new AppError(403, 'You do not have permission to update this follow-up');
  }

  // Verify assignedTo member if being updated
  if (data.assignedTo && data.assignedTo !== followup.assignedTo) {
    const assignee = await prisma.workspaceMember.findFirst({
      where: {
        id: data.assignedTo,
        workspaceId,
      },
    });

    if (!assignee) {
      throw new AppError(404, 'Assigned member not found');
    }
  }

  const updatedFollowup = await prisma.followup.update({
    where: { id: followupId },
    data: {
      assignedTo: data.assignedTo,
      dueAt: data.dueAt ? new Date(data.dueAt) : undefined,
      status: data.status,
      notes: data.notes,
    },
    include: {
      student: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      group: {
        select: {
          id: true,
          name: true,
        },
      },
      creator: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      assignee: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      },
    },
  });

  const now = new Date();
  return {
    ...updatedFollowup,
    isOverdue: updatedFollowup.status === 'PENDING' && updatedFollowup.dueAt < now,
  };
};

/**
 * Delete a follow-up
 */
export const deleteFollowup = async (
  followupId: string,
  workspaceId: string,
  userId: string
) => {
  const followup = await prisma.followup.findFirst({
    where: {
      id: followupId,
      workspaceId,
    },
  });

  if (!followup) {
    throw new AppError(404, 'Follow-up not found');
  }

  // Only creator or admin can delete
  const membership = await prisma.workspaceMember.findFirst({
    where: {
      userId,
      workspaceId,
    },
  });

  if (followup.createdBy !== userId && membership?.role !== 'ADMIN') {
    throw new AppError(403, 'Only the creator or admin can delete this follow-up');
  }

  await prisma.followup.delete({
    where: { id: followupId },
  });

  return { message: 'Follow-up deleted successfully' };
};

