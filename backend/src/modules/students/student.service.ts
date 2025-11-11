import { prisma } from '../../db/client';
import { AppError } from '../../middleware/error-handler';
import {
  CreateStudentInput,
  UpdateStudentInput,
  ListStudentsInput,
  AddPhoneInput,
} from './student.schemas';

/**
 * Create a new student
 */
export const createStudent = async (
  workspaceId: string,
  data: CreateStudentInput
) => {
  if (data.email) {
    const existing = await prisma.student.findFirst({
      where: { workspaceId, email: data.email, isDeleted: false },
    });
    if (existing) throw new AppError(409, 'Student with this email already exists');
  }

  const student = await prisma.student.create({
    data: {
      workspaceId,
      name: data.name,
      email: data.email,
      tags: data.tags || [],
      phones: {
        create: (data.phones || []).map((p) => ({
          workspaceId,
          phone: p.phone,
          isPrimary: p.isPrimary || false,
        })),
      },
    },
    include: { phones: true },
  });

  return student;
};

/**
 * List students with search and filters
 */
export const listStudents = async (
  workspaceId: string,
  userId: string,
  options: ListStudentsInput
) => {
  // Verify user has access to workspace
  const membership = await prisma.workspaceMember.findFirst({
    where: {
      userId,
      workspaceId,
    },
    include: {
      groupAccess: true,
    },
  });

  if (!membership) {
    throw new AppError(403, 'Access denied');
  }

  // Build where clause
  const where: any = {
    workspaceId,
    isDeleted: false,
  };

  // Search query (name, email, or phone)
  if (options.q) {
    where.OR = [
      { name: { contains: options.q, mode: 'insensitive' } },
      ...(options.q.includes('@') ? [{ email: { contains: options.q, mode: 'insensitive' } }] : []),
      {
        phones: {
          some: {
            phone: { contains: options.q },
          },
        },
      },
    ];
  }

  // Build enrollment filter
  const enrollmentFilter: any = {
    isActive: true,
  };

  // Filter by group (only if user has access to that group)
  if (options.groupId) {
    // Check if user has access to this group
    if (membership.role !== 'ADMIN') {
      const hasAccess = membership.groupAccess.some(
        (access) => access.groupId === options.groupId
      );
      if (!hasAccess) {
        throw new AppError(403, 'Access denied to this group');
      }
    }
    enrollmentFilter.groupId = options.groupId;
  }

  // Filter by course
  if (options.courseId) {
    enrollmentFilter.courseId = options.courseId;
  }

  // Filter by module
  if (options.moduleId) {
    enrollmentFilter.moduleId = options.moduleId;
  }

  // Apply enrollment filter if any
  if (Object.keys(enrollmentFilter).length > 0) {
    where.enrollments = {
      some: enrollmentFilter,
    };
  }

  // Filter by status (requires groupId)
  if (options.status && options.groupId) {
    where.statuses = {
      some: {
        groupId: options.groupId,
        status: options.status,
      },
    };
  }

  // Calculate pagination
  const page = options.page || 1;
  const size = Math.min(options.size || 20, 100);
  const skip = (page - 1) * size;

  // Get students with pagination
  const [students, total] = await Promise.all([
    prisma.student.findMany({
      where,
      include: {
        phones: {
          where: { isPrimary: true },
          take: 1,
        },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: size,
    }),
    prisma.student.count({ where }),
  ]);

  return {
    students,
    pagination: {
      page,
      size,
      total,
      totalPages: Math.ceil(total / size),
    },
  };
};

/**
 * Get student profile with timeline
 */
export const getStudent = async (studentId: string, workspaceId: string) => {
  const student = await prisma.student.findFirst({
    where: {
      id: studentId,
      workspaceId,
      isDeleted: false,
    },
    include: {
      phones: {
        orderBy: { isPrimary: 'desc' },
      },
      enrollments: {
        where: { isActive: true },
        include: {
          group: {
            select: {
              id: true,
              name: true,
            },
          },
          course: {
            select: {
              id: true,
              name: true,
            },
          },
          module: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
      statuses: {
        include: {
          group: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
      _count: {
        select: {
          calls: true,
          followups: true,
        },
      },
    },
  });

  if (!student) {
    throw new AppError(404, 'Student not found');
  }

  // Get timeline (calls and follow-ups)
  const [calls, followups] = await Promise.all([
    prisma.call.findMany({
      where: {
        studentId,
        workspaceId,
      },
      include: {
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
          },
        },
      },
      orderBy: { callDate: 'desc' },
      take: 20, // Last 20 calls
    }),
    prisma.followup.findMany({
      where: {
        studentId,
        workspaceId,
      },
      include: {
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
          },
        },
        assignee: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
      orderBy: { dueAt: 'desc' },
      take: 20, // Last 20 follow-ups
    }),
  ]);

  return {
    ...student,
    timeline: {
      calls,
      followups,
    },
  };
};

/**
 * Update a student
 */
export const updateStudent = async (
  studentId: string,
  workspaceId: string,
  data: UpdateStudentInput
) => {
  const student = await prisma.student.findFirst({
    where: {
      id: studentId,
      workspaceId,
      isDeleted: false,
    },
  });

  if (!student) {
    throw new AppError(404, 'Student not found');
  }

  // Check email uniqueness if being updated
  if (data.email && data.email !== student.email) {
    const existing = await prisma.student.findFirst({
      where: {
        workspaceId,
        email: data.email,
        isDeleted: false,
        id: { not: studentId },
      },
    });

    if (existing) {
      throw new AppError(409, 'Student with this email already exists');
    }
  }

  const updated = await prisma.student.update({
    where: { id: studentId },
    data: {
      name: data.name,
      email: data.email === null ? null : data.email,
      tags: data.tags,
    },
    include: {
      phones: {
        orderBy: { isPrimary: 'desc' },
      },
    },
  });

  return updated;
};

/**
 * Soft delete a student
 */
export const deleteStudent = async (studentId: string, workspaceId: string) => {
  const student = await prisma.student.findFirst({
    where: {
      id: studentId,
      workspaceId,
      isDeleted: false,
    },
  });

  if (!student) {
    throw new AppError(404, 'Student not found');
  }

  await prisma.student.update({
    where: { id: studentId },
    data: { isDeleted: true },
  });

  return { message: 'Student deleted successfully' };
};

/**
 * Add phone to student
 */
export const addPhone = async (
  studentId: string,
  workspaceId: string,
  data: AddPhoneInput
) => {
  const student = await prisma.student.findFirst({
    where: {
      id: studentId,
      workspaceId,
      isDeleted: false,
    },
  });

  if (!student) {
    throw new AppError(404, 'Student not found');
  }

  // Check if phone already exists in workspace
  const existing = await prisma.studentPhone.findFirst({
    where: {
      workspaceId,
      phone: data.phone,
    },
  });

  if (existing) {
    throw new AppError(409, 'This phone number is already associated with another student');
  }

  // If setting as primary, unset other primary phones
  if (data.isPrimary) {
    await prisma.studentPhone.updateMany({
      where: {
        studentId,
        isPrimary: true,
      },
      data: {
        isPrimary: false,
      },
    });
  }

  const phone = await prisma.studentPhone.create({
    data: {
      studentId,
      workspaceId,
      phone: data.phone,
      isPrimary: data.isPrimary || false,
    },
  });

  return phone;
};

/**
 * Remove phone from student
 */
export const removePhone = async (
  studentId: string,
  workspaceId: string,
  phoneId: string
) => {
  const phone = await prisma.studentPhone.findFirst({
    where: {
      id: phoneId,
      studentId,
      workspaceId,
    },
  });

  if (!phone) {
    throw new AppError(404, 'Phone not found');
  }

  await prisma.studentPhone.delete({
    where: { id: phoneId },
  });

  return { message: 'Phone removed successfully' };
};

