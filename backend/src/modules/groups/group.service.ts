import { prisma } from '../../db/client';
import { AppError } from '../../middleware/error-handler';
import { CreateGroupInput, UpdateGroupInput } from './group.schemas';

/**
 * Create a new group
 */
export const createGroup = async (
  workspaceId: string,
  userId: string,
  data: CreateGroupInput
) => {
  // Check if group name already exists in workspace
  const existing = await prisma.group.findUnique({
    where: {
      workspaceId_name: {
        workspaceId,
        name: data.name,
      },
    },
  });

  if (existing) {
    throw new AppError(409, 'A group with this name already exists');
  }

  const group = await prisma.group.create({
    data: {
      workspaceId,
      name: data.name,
      isActive: data.isActive !== undefined ? data.isActive : true,
    },
    include: {
      _count: {
        select: {
          enrollments: true,
          calls: true,
          followups: true,
        },
      },
    },
  });

  return group;
};

/**
 * List all groups for a workspace
 */
export const listGroups = async (workspaceId: string, userId: string) => {
  // Get user's membership and group access
  const membership = await prisma.workspaceMember.findFirst({
    where: {
      userId,
      workspaceId,
    },
    include: {
      groupAccess: {
        include: {
          group: true,
        },
      },
    },
  });

  if (!membership) {
    throw new AppError(403, 'Access denied');
  }

  // Admins see all groups, members only see groups they have access to
  const where: any = {
    workspaceId,
  };

  if (membership.role !== 'ADMIN') {
    const accessibleGroupIds = membership.groupAccess.map((access) => access.groupId);
    where.id = { in: accessibleGroupIds };
  }

  const groups = await prisma.group.findMany({
    where,
    include: {
      _count: {
        select: {
          enrollments: true,
          calls: true,
          followups: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  return groups;
};

/**
 * Get group details
 */
export const getGroup = async (groupId: string, workspaceId: string, userId: string) => {
  // Verify group exists and user has access
  const group = await prisma.group.findFirst({
    where: {
      id: groupId,
      workspaceId,
    },
    include: {
      _count: {
        select: {
          enrollments: true,
          calls: true,
          followups: true,
          callLists: true,
        },
      },
    },
  });

  if (!group) {
    throw new AppError(404, 'Group not found');
  }

  // Verify user has access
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

  return group;
};

/**
 * Update a group
 */
export const updateGroup = async (
  groupId: string,
  workspaceId: string,
  userId: string,
  data: UpdateGroupInput
) => {
  // Verify group exists and user has access
  const group = await prisma.group.findFirst({
    where: {
      id: groupId,
      workspaceId,
    },
  });

  if (!group) {
    throw new AppError(404, 'Group not found');
  }

  // Verify user has access (must be admin)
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

  // Check name uniqueness if being updated
  if (data.name && data.name !== group.name) {
    const existing = await prisma.group.findUnique({
      where: {
        workspaceId_name: {
          workspaceId,
          name: data.name,
        },
      },
    });

    if (existing) {
      throw new AppError(409, 'A group with this name already exists');
    }
  }

  const updated = await prisma.group.update({
    where: { id: groupId },
    data: {
      name: data.name,
      isActive: data.isActive,
    },
    include: {
      _count: {
        select: {
          enrollments: true,
          calls: true,
          followups: true,
        },
      },
    },
  });

  return updated;
};

/**
 * Delete a group
 */
export const deleteGroup = async (groupId: string, workspaceId: string, userId: string) => {
  // Verify group exists
  const group = await prisma.group.findFirst({
    where: {
      id: groupId,
      workspaceId,
    },
    include: {
      _count: {
        select: {
          enrollments: true,
          statuses: true,
          calls: true,
          followups: true,
        },
      },
    },
  });

  if (!group) {
    throw new AppError(404, 'Group not found');
  }

  // Only admins can delete groups
  const membership = await prisma.workspaceMember.findFirst({
    where: {
      userId,
      workspaceId,
    },
  });

  if (membership?.role !== 'ADMIN') {
    throw new AppError(403, 'Only admins can delete groups');
  }

  // Check if group has associated data
  const hasData =
    (group._count?.enrollments ?? 0) > 0 ||
    (group._count?.calls ?? 0) > 0 ||
    (group._count?.followups ?? 0) > 0;

  if (hasData) {
    // Soft delete by deactivating
    await prisma.group.update({
      where: { id: groupId },
      data: { isActive: false },
    });
    return { message: 'Group deactivated (has associated data)' };
  }

  // Hard delete if no data
  await prisma.group.delete({
    where: { id: groupId },
  });

  return { message: 'Group deleted successfully' };
};

