const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');
const { successResponse, errorResponse } = require('../utils/response');
const logger = require('../utils/logger');

const prisma = new PrismaClient();

const generateToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

const register = async (req, res) => {
  try {
    const { fullName, email, password } = req.body;

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return errorResponse(res, 'Email address is already registered.', 409);
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: { fullName, email, password: hashedPassword },
      select: { id: true, fullName: true, email: true, createdAt: true },
    });

    const token = generateToken(user.id);

    logger.info(`New user registered: ${email}`);

    return successResponse(
      res,
      { user, token },
      'Account created successfully.',
      201
    );
  } catch (error) {
    logger.error('Register error:', error);
    return errorResponse(res, 'Registration failed. Please try again.', 500);
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return errorResponse(res, 'Invalid email or password.', 401);
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return errorResponse(res, 'Invalid email or password.', 401);
    }

    const token = generateToken(user.id);

    const { password: _, ...userWithoutPassword } = user;

    logger.info(`User logged in: ${email}`);

    return successResponse(
      res,
      { user: userWithoutPassword, token },
      'Login successful.'
    );
  } catch (error) {
    logger.error('Login error:', error);
    return errorResponse(res, 'Login failed. Please try again.', 500);
  }
};

const logout = async (req, res) => {
  // JWT is stateless — client removes the token.
  // For production, implement a token blacklist with Redis.
  logger.info(`User logged out: ${req.user.email}`);
  return successResponse(res, null, 'Logged out successfully.');
};

const getMe = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { id: true, fullName: true, email: true, createdAt: true },
    });
    return successResponse(res, { user });
  } catch (error) {
    logger.error('Get me error:', error);
    return errorResponse(res, 'Failed to fetch user.', 500);
  }
};

module.exports = { register, login, logout, getMe };
