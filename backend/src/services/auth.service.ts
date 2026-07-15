import bcrypt from 'bcrypt';
import { prisma } from '../config/database';
import { tokenService } from './token.service';
import { auditService } from './audit.service';
import {
  AppError,
  ConflictError,
  UnauthorizedError,
  NotFoundError,
  BadRequestError,
} from '../middleware/errorHandler';
import {
  RegisterInput,
  LoginInput,
  ChangePasswordInput,
} from '../validators/auth.validator';
import { logger } from '../utils/logger';

const SALT_ROUNDS = 12;

export class AuthService {
  async register(input: RegisterInput, ipAddress?: string, userAgent?: string) {
    const existingUser = await prisma.user.findUnique({
      where: { email: input.email },
    });

    if (existingUser) {
      throw new ConflictError('User with this email already exists');
    }

    const hashedPassword = await bcrypt.hash(input.password, SALT_ROUNDS);
    const emailVerifyToken = tokenService.generateEmailVerifyToken();

    const user = await prisma.user.create({
      data: {
        email: input.email,
        password: hashedPassword,
        firstName: input.firstName,
        lastName: input.lastName,
        emailVerifyToken,
      },
    });

    // Generate tokens
    const accessToken = tokenService.generateAccessToken(user.id, user.email);
    const refreshToken = tokenService.generateRefreshToken(user.id, user.email);

    // Save refresh token
    await tokenService.saveRefreshToken(user.id, refreshToken, userAgent, ipAddress);

    // Audit log
    await auditService.log({
      userId: user.id,
      action: 'USER_REGISTER',
      resource: 'user',
      resourceId: user.id,
      ipAddress,
      userAgent,
    });

    logger.info(`User registered: ${user.email}`);

    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
      },
      accessToken,
      refreshToken,
    };
  }

  async login(input: LoginInput, ipAddress?: string, userAgent?: string) {
    const user = await prisma.user.findUnique({
      where: { email: input.email },
    });

    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    if (user.status !== 'ACTIVE') {
      throw new UnauthorizedError('Account is not active');
    }

    const isPasswordValid = await bcrypt.compare(input.password, user.password);

    if (!isPasswordValid) {
      throw new UnauthorizedError('Invalid email or password');
    }

    // Generate tokens
    const accessToken = tokenService.generateAccessToken(user.id, user.email);
    const refreshToken = tokenService.generateRefreshToken(user.id, user.email);

    // Save refresh token
    await tokenService.saveRefreshToken(user.id, refreshToken, userAgent, ipAddress);

    // Update last login
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    // Create session
    await prisma.userSession.create({
      data: {
        userId: user.id,
        userAgent,
        ipAddress,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      },
    });

    // Audit log
    await auditService.log({
      userId: user.id,
      action: 'USER_LOGIN',
      resource: 'user',
      resourceId: user.id,
      ipAddress,
      userAgent,
    });

    logger.info(`User logged in: ${user.email}`);

    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        emailVerified: user.emailVerified,
      },
      accessToken,
      refreshToken,
    };
  }

  async logout(userId: string, refreshToken: string, ipAddress?: string, userAgent?: string) {
    await tokenService.revokeRefreshToken(refreshToken);

    // Deactivate sessions
    await prisma.userSession.updateMany({
      where: { userId, isActive: true },
      data: { isActive: false },
    });

    // Audit log
    await auditService.log({
      userId,
      action: 'USER_LOGOUT',
      resource: 'user',
      resourceId: userId,
      ipAddress,
      userAgent,
    });

    logger.info(`User logged out: ${userId}`);
  }

  async refreshTokens(refreshToken: string, ipAddress?: string, userAgent?: string) {
    // Verify the token is valid
    const isValid = await tokenService.isRefreshTokenValid(refreshToken);
    if (!isValid) {
      throw new UnauthorizedError('Invalid or expired refresh token');
    }

    // Verify JWT signature
    const decoded = tokenService.verifyRefreshToken(refreshToken);

    // Revoke old token (token rotation)
    await tokenService.revokeRefreshToken(refreshToken);

    // Generate new tokens
    const newAccessToken = tokenService.generateAccessToken(decoded.userId, decoded.email);
    const newRefreshToken = tokenService.generateRefreshToken(decoded.userId, decoded.email);

    // Save new refresh token
    await tokenService.saveRefreshToken(decoded.userId, newRefreshToken, userAgent, ipAddress);

    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    };
  }

  async changePassword(userId: string, input: ChangePasswordInput, ipAddress?: string, userAgent?: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    const isCurrentPasswordValid = await bcrypt.compare(input.currentPassword, user.password);
    if (!isCurrentPasswordValid) {
      throw new BadRequestError('Current password is incorrect');
    }

    const hashedPassword = await bcrypt.hash(input.newPassword, SALT_ROUNDS);

    await prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    });

    // Revoke all refresh tokens (force re-login on all devices)
    await tokenService.revokeAllUserTokens(userId);

    // Audit log
    await auditService.log({
      userId,
      action: 'USER_PASSWORD_CHANGE',
      resource: 'user',
      resourceId: userId,
      ipAddress,
      userAgent,
    });

    logger.info(`Password changed for user: ${userId}`);
  }

  async forgotPassword(email: string, ipAddress?: string, userAgent?: string) {
    const user = await prisma.user.findUnique({
      where: { email },
    });

    // Always return success to prevent email enumeration
    if (!user) {
      return;
    }

    const resetToken = tokenService.generatePasswordResetToken();
    const resetExpiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordResetToken: resetToken,
        passwordResetExpiry: resetExpiry,
      },
    });

    // TODO: Send email with reset link
    logger.info(`Password reset token generated for user: ${user.email}`);

    // Audit log
    await auditService.log({
      userId: user.id,
      action: 'USER_PASSWORD_RESET',
      resource: 'user',
      resourceId: user.id,
      details: JSON.stringify({ step: 'token_generated' }),
      ipAddress,
      userAgent,
    });
  }

  async resetPassword(token: string, newPassword: string, ipAddress?: string, userAgent?: string) {
    const user = await prisma.user.findFirst({
      where: {
        passwordResetToken: token,
        passwordResetExpiry: { gt: new Date() },
      },
    });

    if (!user) {
      throw new BadRequestError('Invalid or expired reset token');
    }

    const hashedPassword = await bcrypt.hash(newPassword, SALT_ROUNDS);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
        passwordResetToken: null,
        passwordResetExpiry: null,
      },
    });

    // Revoke all refresh tokens
    await tokenService.revokeAllUserTokens(user.id);

    // Audit log
    await auditService.log({
      userId: user.id,
      action: 'USER_PASSWORD_RESET',
      resource: 'user',
      resourceId: user.id,
      details: JSON.stringify({ step: 'password_reset_complete' }),
      ipAddress,
      userAgent,
    });

    logger.info(`Password reset completed for user: ${user.email}`);
  }
}

export const authService = new AuthService();
