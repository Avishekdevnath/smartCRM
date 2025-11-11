import { Response } from 'express';
import { AuthRequest } from '../../middleware/auth-guard';
import * as authService from './auth.service';
import { asyncHandler } from '../../middleware/error-handler';

export const signup = asyncHandler(async (req: AuthRequest, res: Response) => {
  const result = await authService.signup(req.validatedData);
  res.status(201).json(result);
});

export const login = asyncHandler(async (req: AuthRequest, res: Response) => {
  const result = await authService.login(req.validatedData);
  res.json(result);
});

export const refresh = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { refreshToken } = req.validatedData;
  const result = await authService.refreshAccessToken(refreshToken);
  res.json(result);
});

export const me = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = await authService.getCurrentUser(req.user!.sub);
  res.json(user);
});

export const logout = asyncHandler(async (req: AuthRequest, res: Response) => {
  // In a production app, you might want to blacklist the token
  // or store refresh tokens in the database and delete them on logout
  res.json({ message: 'Logged out successfully' });
});

export const verifyEmail = asyncHandler(async (req: AuthRequest, res: Response) => {
  const result = await authService.verifyEmail(req.validatedData);
  res.json(result);
});

export const resendVerificationEmail = asyncHandler(async (req: AuthRequest, res: Response) => {
  const result = await authService.resendVerificationEmail(req.validatedData);
  res.json(result);
});

