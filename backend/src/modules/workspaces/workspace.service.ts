import { prisma } from '../../db/client';
import { AppError } from '../../middleware/error-handler';
import {
  CreateWorkspaceInput,
  UpdateWorkspaceInput,
  InviteMemberInput,
  UpdateMemberInput,
  GrantGroupAccessInput,
} from './workspace.schemas';

export const createWorkspace = async (userId: string, data: CreateWorkspaceInput) => {
  // Check user's plan - Free plan can only have 1 workspace
  const existingMemberships = await prisma.workspaceMember.findMany({
    where: { userId },
    include: {
      workspace: true,
    },
  });

  // Check if user already has a workspace with FREE plan
  const hasFreePlanWorkspace = existingMemberships.some(
    (m) => m.workspace.plan === 'FREE'
  );

  if (hasFreePlanWorkspace && existingMemberships.length >= 1) {
    throw new AppError(
      403,
      'Free plan allows only 1 workspace. Please upgrade to create more workspaces.'
    );
  }

  // Create workspace and add user as admin
  const workspace = await prisma.workspace.create({
    data: {
      ...data,
      members: {
        create: {
          userId,
          role: 'ADMIN',
        },
      },
    },
    include: {
      members: {
        include: {
          user: {
            select: {
              id: true,
              email: true,
              name: true,
            },
          },
        },
      },
    },
  });

  return workspace;
};

export const getWorkspaces = async (userId: string) => {
  const memberships = await prisma.workspaceMember.findMany({
    where: { userId },
    include: {
      workspace: {
        include: {
          _count: {
            select: {
              members: true,
              groups: true,
              students: true,
            },
          },
        },
      },
    },
  });

  return memberships.map((m) => ({
    id: m.workspace.id,
    name: m.workspace.name,
    logo: m.workspace.logo,
    plan: m.workspace.plan,
    timezone: m.workspace.timezone,
    role: m.role,
    memberCount: m.workspace._count.members,
    groupCount: m.workspace._count.groups,
    studentCount: m.workspace._count.students,
    createdAt: m.workspace.createdAt,
  }));
};

export const getWorkspace = async (workspaceId: string, userId: string) => {
  const workspace = await prisma.workspace.findUnique({
    where: { id: workspaceId },
    include: {
      members: {
        include: {
          user: {
            select: {
              id: true,
              email: true,
              name: true,
            },
          },
          groupAccess: {
            include: {
              group: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
      },
      _count: {
        select: {
          groups: true,
          courses: true,
          students: true,
          calls: true,
          followups: true,
        },
      },
    },
  });

  if (!workspace) {
    throw new AppError(404, 'Workspace not found');
  }

  // Check if user is a member
  const membership = workspace.members.find((m) => m.userId === userId);
  if (!membership) {
    throw new AppError(403, 'Access denied to this workspace');
  }

  return workspace;
};

export const updateWorkspace = async (
  workspaceId: string,
  data: UpdateWorkspaceInput
) => {
  const workspace = await prisma.workspace.update({
    where: { id: workspaceId },
    data,
  });

  return workspace;
};

export const inviteMember = async (
  workspaceId: string,
  data: InviteMemberInput
) => {
  // Check if user exists
  const user = await prisma.user.findUnique({
    where: { email: data.email },
  });

  if (!user) {
    throw new AppError(404, 'User with this email not found. They need to signup first.');
  }

  // Check if already a member
  const existingMember = await prisma.workspaceMember.findUnique({
    where: {
      userId_workspaceId: {
        userId: user.id,
        workspaceId,
      },
    },
  });

  if (existingMember) {
    throw new AppError(409, 'User is already a member of this workspace');
  }

  // Create membership
  const member = await prisma.workspaceMember.create({
    data: {
      userId: user.id,
      workspaceId,
      role: data.role,
      groupAccess: data.groupIds
        ? {
            create: data.groupIds.map((groupId) => ({
              groupId,
            })),
          }
        : undefined,
    },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          name: true,
        },
      },
      groupAccess: {
        include: {
          group: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
    },
  });

  return member;
};

export const getMembers = async (workspaceId: string) => {
  const members = await prisma.workspaceMember.findMany({
    where: { workspaceId },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          name: true,
        },
      },
      groupAccess: {
        include: {
          group: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
    },
  });

  return members;
};

export const updateMember = async (
  memberId: string,
  data: UpdateMemberInput
) => {
  const member = await prisma.workspaceMember.update({
    where: { id: memberId },
    data,
    include: {
      user: {
        select: {
          id: true,
          email: true,
          name: true,
        },
      },
    },
  });

  return member;
};

export const grantGroupAccess = async (
  memberId: string,
  data: GrantGroupAccessInput
) => {
  // Remove existing group access
  await prisma.groupAccess.deleteMany({
    where: { memberId },
  });

  // Create new group access
  const groupAccess = await prisma.groupAccess.createMany({
    data: data.groupIds.map((groupId) => ({
      memberId,
      groupId,
    })),
  });

  return { granted: groupAccess.count };
};

export const removeMember = async (memberId: string) => {
  // Delete member (cascade will remove group access)
  await prisma.workspaceMember.delete({
    where: { id: memberId },
  });

  return { message: 'Member removed successfully' };
};

