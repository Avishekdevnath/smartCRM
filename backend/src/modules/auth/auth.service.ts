import { prisma } from '../../db/client';
import { hashPassword, comparePassword } from '../../auth/password';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../../auth/jwt';
import { AppError } from '../../middleware/error-handler';
import { SignupInput, LoginInput, VerifyEmailInput, ResendVerificationInput } from './auth.schemas';
import { acceptInvitation } from '../invitations/invitation.service';
import { sendVerificationEmail } from '../../utils/email';
import { randomBytes } from 'crypto';
import { logger } from '../../config/logger';

export const signup = async (data: SignupInput) => {
  // Check if user already exists
  const existingUser = await prisma.user.findUnique({
    where: { email: data.email },
  });

  if (existingUser) {
    throw new AppError(409, 'User with this email already exists');
  }

  // Hash password
  const passwordHash = await hashPassword(data.password);

  // Generate verification token
  const verificationToken = randomBytes(32).toString('hex');
  const verificationTokenExpiresAt = new Date();
  verificationTokenExpiresAt.setHours(verificationTokenExpiresAt.getHours() + 24); // 24 hours expiry

  // Create user
  const user = await prisma.user.create({
    data: {
      email: data.email,
      passwordHash,
      name: data.name,
      emailVerified: false,
      verificationToken,
      verificationTokenExpiresAt,
    },
    select: {
      id: true,
      email: true,
      name: true,
      emailVerified: true,
      createdAt: true,
    },
  });

  // Send verification email
  try {
    await sendVerificationEmail(data.email, verificationToken, data.name || undefined);
  } catch (error) {
    logger.error({ error, userId: user.id }, 'Failed to send verification email');
    // Don't fail signup if email fails - user can resend later
  }

  // Handle invitation acceptance if token provided
  let invitationResult = null;
  if (data.invitationToken) {
    try {
      invitationResult = await acceptInvitation(data.invitationToken, user.id);
    } catch (error) {
      // If invitation fails, user is still created but not added to workspace
      // Log error but don't fail signup
      logger.error({ error, userId: user.id }, 'Failed to accept invitation during signup');
    }
  }

  return {
    user,
    invitation: invitationResult,
    message: invitationResult
      ? `Account created and added to ${invitationResult.workspaceName}. Please check your email to verify your account.`
      : 'Account created successfully. Please check your email to verify your account before logging in.',
  };
};

export const login = async (data: LoginInput) => {
  // Find user
  const user = await prisma.user.findUnique({
    where: { email: data.email },
    include: {
      memberships: {
        include: {
          workspace: true,
        },
        take: 1, // Get first workspace
      },
    },
  });

  if (!user) {
    throw new AppError(401, 'Invalid email or password');
  }

  // Verify password
  const isValidPassword = await comparePassword(data.password, user.passwordHash);

  if (!isValidPassword) {
    throw new AppError(401, 'Invalid email or password');
  }

  // Check if email is verified (optional - you can make this required)
  if (!user.emailVerified) {
    throw new AppError(403, 'Please verify your email address before logging in. Check your inbox for the verification link.');
  }

  // Get default workspace (first workspace membership)
  const defaultWorkspace = user.memberships[0];

  if (!defaultWorkspace) {
    // User has no workspace yet → issue provisional access token so they can create one
    const refreshToken = signRefreshToken(user.id);
    const provisionalAccessToken = signAccessToken({
      sub: user.id,
      workspaceId: '', // will be set after workspace creation
      role: 'ADMIN', // creator will become ADMIN of the new workspace
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
      },
      accessToken: provisionalAccessToken,
      refreshToken,
      workspace: null,
      message: 'No workspace yet. Use this access token to create one.',
    };
  }

  // Generate tokens
  const accessToken = signAccessToken({
    sub: user.id,
    workspaceId: defaultWorkspace.workspaceId,
    role: defaultWorkspace.role,
  });

  const refreshToken = signRefreshToken(user.id);

  return {
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
    },
    accessToken,
    refreshToken,
    workspace: {
      id: defaultWorkspace.workspace.id,
      name: defaultWorkspace.workspace.name,
      role: defaultWorkspace.role,
    },
  };
};

export const refreshAccessToken = async (refreshToken: string) => {
  // Verify refresh token
  const payload = verifyRefreshToken(refreshToken);

  // Get user with workspace
  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    include: {
      memberships: {
        include: {
          workspace: true,
        },
        take: 1,
      },
    },
  });

  if (!user) {
    throw new AppError(401, 'User not found');
  }

  const defaultWorkspace = user.memberships[0];

  if (!defaultWorkspace) {
    // Return provisional access token so client can call workspace create
    const provisionalAccessToken = signAccessToken({
      sub: user.id,
      workspaceId: '',
      role: 'ADMIN',
    });

    return {
      accessToken: provisionalAccessToken,
      workspace: null,
      message: 'No workspace yet. Use this access token to create one.',
    } as any;
  }

  // Generate new access token
  const accessToken = signAccessToken({
    sub: user.id,
    workspaceId: defaultWorkspace.workspaceId,
    role: defaultWorkspace.role,
  });

  return {
    accessToken,
    workspace: {
      id: defaultWorkspace.workspace.id,
      name: defaultWorkspace.workspace.name,
      role: defaultWorkspace.role,
    },
  };
};

export const getCurrentUser = async (userId: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      name: true,
      createdAt: true,
      memberships: {
        include: {
          workspace: {
            select: {
              id: true,
              name: true,
              logo: true,
              plan: true,
            },
          },
        },
      },
    },
  });

  if (!user) {
    throw new AppError(404, 'User not found');
  }

  return user;
};

/**
 * Verify user email address
 */
export const verifyEmail = async (data: VerifyEmailInput) => {
  // Validate token format (64 hex characters)
  const tokenRegex = /^[a-f0-9]{64}$/i;
  if (!tokenRegex.test(data.token)) {
    throw new AppError(400, 'Invalid token format');
  }

  // Find user by verification token
  const user = await prisma.user.findUnique({
    where: { verificationToken: data.token },
  });

  if (!user) {
    throw new AppError(400, 'Invalid or expired verification token');
  }

  // Check if token has expired
  if (user.verificationTokenExpiresAt && user.verificationTokenExpiresAt < new Date()) {
    throw new AppError(400, 'Verification token has expired. Please request a new one.');
  }

  // Check if already verified
  if (user.emailVerified) {
    // Clean up token even if already verified
    await prisma.user.update({
      where: { id: user.id },
      data: {
        verificationToken: null,
        verificationTokenExpiresAt: null,
      },
    });
    throw new AppError(400, 'Email address is already verified');
  }

  // Update user to mark email as verified and invalidate token
  await prisma.user.update({
    where: { id: user.id },
    data: {
      emailVerified: true,
      verificationToken: null,
      verificationTokenExpiresAt: null,
    },
  });

  return {
    message: 'Email address verified successfully. You can now log in.',
  };
};

/**
 * Resend verification email
 */
export const resendVerificationEmail = async (data: ResendVerificationInput) => {
  // Find user by email
  const user = await prisma.user.findUnique({
    where: { email: data.email },
  });

  if (!user) {
    // Don't reveal if user exists or not for security
    // Return success message to prevent email enumeration
    return {
      message: 'If an account exists with this email, a verification email has been sent.',
    };
  }

  // Check if already verified
  if (user.emailVerified) {
    throw new AppError(400, 'Email address is already verified');
  }

  // Clean up old expired tokens (older than 48 hours)
  if (user.verificationTokenExpiresAt && user.verificationTokenExpiresAt < new Date(Date.now() - 48 * 60 * 60 * 1000)) {
    // Old token expired, generate new one
  } else if (user.verificationToken) {
    // Token still valid - don't generate new one, just resend email
    try {
      await sendVerificationEmail(user.email, user.verificationToken, user.name || undefined);
      return {
        message: 'Verification email sent. Please check your inbox.',
      };
    } catch (error) {
      logger.error({ error, userId: user.id }, 'Failed to send verification email');
      throw new AppError(500, 'Failed to send verification email. Please try again later.');
    }
  }

  // Generate new verification token (if old one expired or doesn't exist)
  const verificationToken = randomBytes(32).toString('hex');
  const verificationTokenExpiresAt = new Date();
  verificationTokenExpiresAt.setHours(verificationTokenExpiresAt.getHours() + 24); // 24 hours expiry

  // Update user with new token (invalidates old token)
  await prisma.user.update({
    where: { id: user.id },
    data: {
      verificationToken,
      verificationTokenExpiresAt,
    },
  });

  // Send verification email
  try {
    await sendVerificationEmail(user.email, verificationToken, user.name || undefined);
  } catch (error) {
    logger.error({ error, userId: user.id }, 'Failed to send verification email');
    throw new AppError(500, 'Failed to send verification email. Please try again later.');
  }

  return {
    message: 'Verification email sent. Please check your inbox.',
  };
};

