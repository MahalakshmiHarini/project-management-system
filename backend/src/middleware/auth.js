const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');
const { errorResponse } = require('../utils/response');
const logger = require('../utils/logger');

const prisma = new PrismaClient();

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return errorResponse(res, 'Access denied. No token provided.', 401);
    }

    const token = authHeader.split(' ')[1];

    if (!token) {
      return errorResponse(res, 'Access denied. Invalid token format.', 401);
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { id: true, email: true, fullName: true },
    });

    if (!user) {
      return errorResponse(res, 'Access denied. User not found.', 401);
    }

    req.user = user;
    next();
  } catch (error) {
    logger.error('Authentication error:', error.message);

    if (error.name === 'JsonWebTokenError') {
      return errorResponse(res, 'Access denied. Invalid token.', 401);
    }
    if (error.name === 'TokenExpiredError') {
      return errorResponse(res, 'Access denied. Token expired.', 401);
    }

    return errorResponse(res, 'Authentication failed.', 500);
  }
};

module.exports = { authenticate };
