import { prisma } from '../../db/client';
import { AppError } from '../../middleware/error-handler';
import {
  CreateCallListInput,
  UpdateCallListInput,
  AddCallListItemsInput,
  AssignCallListItemsInput,
  UpdateCallListItemInput,
  ListCallListItemsInput,
} from './call-list.schemas';

/**
 * Create a call list
 */
export const createCallList = async (
  workspaceId: string,
  userId: string,
  data: CreateCallListInput
) => {
  // Verify group belongs to workspace
  const group = await prisma.group.findFirst({
    where: {
      id: data.groupId,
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
        where: { groupId: data.groupId },
      },
    },
  });

  if (!membership) {
    throw new AppError(403, 'Access denied');
  }

  if (membership.role !== 'ADMIN' && membership.groupAccess.length === 0) {
    throw new AppError(403, 'Access denied to this group');
  }

  const callList = await prisma.callList.create({
    data: {
      workspaceId,
      groupId: data.groupId,
      name: data.name,
      source: data.source,
      meta: (data.meta as any) || null,
    },
    include: {
      group: {
        select: {
          id: true,
          name: true,
        },
      },
      _count: {
        select: {
          items: true,
        },
      },
    },
  });

  return callList;
};

/**
 * List call lists for a workspace/group
 */
export const listCallLists = async (workspaceId: string, groupId?: string) => {
  const where: any = { workspaceId };
  if (groupId) {
    where.groupId = groupId;
  }

  const callLists = await prisma.callList.findMany({
    where,
    include: {
      group: {
        select: {
          id: true,
          name: true,
        },
      },
      _count: {
        select: {
          items: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  return callLists;
};

/**
 * Get call list details
 */
export const getCallList = async (listId: string, workspaceId: string) => {
  const callList = await prisma.callList.findFirst({
    where: {
      id: listId,
      workspaceId,
    },
    include: {
      group: {
        select: {
          id: true,
          name: true,
        },
      },
      _count: {
        select: {
          items: true,
        },
      },
    },
  });

  if (!callList) {
    throw new AppError(404, 'Call list not found');
  }

  return callList;
};

/**
 * Update a call list
 */
export const updateCallList = async (
  listId: string,
  workspaceId: string,
  data: UpdateCallListInput
) => {
  const callList = await prisma.callList.findFirst({
    where: {
      id: listId,
      workspaceId,
    },
  });

  if (!callList) {
    throw new AppError(404, 'Call list not found');
  }

  const updated = await prisma.callList.update({
    where: { id: listId },
    data: {
      name: data.name,
      meta: data.meta !== undefined ? data.meta : undefined,
    },
    include: {
      group: {
        select: {
          id: true,
          name: true,
        },
      },
      _count: {
        select: {
          items: true,
        },
      },
    },
  });

  return updated;
};

/**
 * Add students to a call list (bulk)
 */
export const addCallListItems = async (
  listId: string,
  workspaceId: string,
  data: AddCallListItemsInput
) => {
  // Verify call list exists and belongs to workspace
  const callList = await prisma.callList.findFirst({
    where: {
      id: listId,
      workspaceId,
    },
  });

  if (!callList) {
    throw new AppError(404, 'Call list not found');
  }

  // Verify all students belong to workspace
  const students = await prisma.student.findMany({
    where: {
      id: { in: data.studentIds },
      workspaceId,
      isDeleted: false,
    },
  });

  if (students.length !== data.studentIds.length) {
    throw new AppError(400, 'One or more students not found');
  }

  // Create items (skip duplicates)
  const items = await Promise.all(
    data.studentIds.map((studentId) =>
      prisma.callListItem.upsert({
        where: {
          callListId_studentId: {
            callListId: listId,
            studentId,
          },
        },
        update: {}, // Don't update if exists
        create: {
          callListId: listId,
          studentId,
          state: 'QUEUED',
          priority: 0,
        },
      })
    )
  );

  return {
    added: items.length,
    items,
  };
};

/**
 * Assign call list items (bulk)
 */
export const assignCallListItems = async (
  listId: string,
  workspaceId: string,
  userId: string,
  data: AssignCallListItemsInput
) => {
  // Verify call list exists
  const callList = await prisma.callList.findFirst({
    where: {
      id: listId,
      workspaceId,
    },
  });

  if (!callList) {
    throw new AppError(404, 'Call list not found');
  }

  // Determine assignee (provided or current user)
  let assignedTo: string;

  if (data.assignedTo) {
    // Verify assignee is a workspace member
    const member = await prisma.workspaceMember.findFirst({
      where: {
        id: data.assignedTo,
        workspaceId,
      },
    });

    if (!member) {
      throw new AppError(404, 'Assigned member not found');
    }

    assignedTo = data.assignedTo;
  } else {
    // Use current user's member ID
    const currentUserMember = await prisma.workspaceMember.findFirst({
      where: {
        userId,
        workspaceId,
      },
    });

    if (!currentUserMember) {
      throw new AppError(403, 'Access denied');
    }

    assignedTo = currentUserMember.id;
  }

  // Update items
  const result = await prisma.callListItem.updateMany({
    where: {
      id: { in: data.itemIds },
      callListId: listId,
    },
    data: {
      assignedTo,
    },
  });

  // Get updated items
  const items = await prisma.callListItem.findMany({
    where: {
      id: { in: data.itemIds },
      callListId: listId,
    },
    include: {
      student: {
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

  return {
    updated: result.count,
    items,
  };
};

/**
 * List call list items with pagination
 */
export const listCallListItems = async (
  listId: string,
  workspaceId: string,
  options: ListCallListItemsInput
) => {
  // Verify call list exists
  const callList = await prisma.callList.findFirst({
    where: {
      id: listId,
      workspaceId,
    },
  });

  if (!callList) {
    throw new AppError(404, 'Call list not found');
  }

  // Build where clause
  const where: any = {
    callListId: listId,
  };

  if (options.state) {
    where.state = options.state;
  }

  if (options.assignedTo) {
    where.assignedTo = options.assignedTo;
  }

  // Calculate pagination
  const page = options.page || 1;
  const size = Math.min(options.size || 20, 100);
  const skip = (page - 1) * size;

  // Get items with pagination
  const [items, total] = await Promise.all([
    prisma.callListItem.findMany({
      where,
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
      orderBy: [
        { priority: 'desc' },
        { createdAt: 'asc' },
      ],
      skip,
      take: size,
    }),
    prisma.callListItem.count({ where }),
  ]);

  return {
    items,
    pagination: {
      page,
      size,
      total,
      totalPages: Math.ceil(total / size),
    },
  };
};

/**
 * Update a call list item
 */
export const updateCallListItem = async (
  itemId: string,
  workspaceId: string,
  data: UpdateCallListItemInput
) => {
  // Verify item exists and belongs to workspace
  const item = await prisma.callListItem.findFirst({
    where: {
      id: itemId,
      callList: {
        workspaceId,
      },
    },
  });

  if (!item) {
    throw new AppError(404, 'Call list item not found');
  }

  const updated = await prisma.callListItem.update({
    where: { id: itemId },
    data: {
      state: data.state,
      priority: data.priority,
      custom: data.custom !== undefined ? data.custom : undefined,
    },
    include: {
      student: {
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
      callList: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });

  return updated;
};

/**
 * Delete a call list
 */
export const deleteCallList = async (listId: string, workspaceId: string) => {
  const callList = await prisma.callList.findFirst({
    where: {
      id: listId,
      workspaceId,
    },
  });

  if (!callList) {
    throw new AppError(404, 'Call list not found');
  }

  await prisma.callList.delete({
    where: { id: listId },
  });

  return { message: 'Call list deleted successfully' };
};

