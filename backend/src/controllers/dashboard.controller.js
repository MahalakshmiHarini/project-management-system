const { PrismaClient } = require('@prisma/client');
const { successResponse, errorResponse } = require('../utils/response');
const logger = require('../utils/logger');

const prisma = new PrismaClient();

const getDashboard = async (req, res) => {
  try {
    const userId = req.user.id;

    const [
      totalProjects,
      projectsInProgress,
      projectsCompleted,
      projectsNotStarted,
      totalTasks,
      completedTasks,
      pendingTasks,
      inProgressTasks,
      recentProjects,
      recentTasks,
    ] = await Promise.all([
      prisma.project.count({ where: { userId } }),
      prisma.project.count({ where: { userId, status: 'IN_PROGRESS' } }),
      prisma.project.count({ where: { userId, status: 'COMPLETED' } }),
      prisma.project.count({ where: { userId, status: 'NOT_STARTED' } }),
      prisma.task.count({ where: { userId } }),
      prisma.task.count({ where: { userId, status: 'COMPLETED' } }),
      prisma.task.count({ where: { userId, status: 'PENDING' } }),
      prisma.task.count({ where: { userId, status: 'IN_PROGRESS' } }),
      prisma.project.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: { _count: { select: { tasks: true } } },
      }),
      prisma.task.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: { project: { select: { id: true, name: true } } },
      }),
    ]);

    const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    return successResponse(res, {
      stats: {
        projects: {
          total: totalProjects,
          inProgress: projectsInProgress,
          completed: projectsCompleted,
          notStarted: projectsNotStarted,
        },
        tasks: {
          total: totalTasks,
          completed: completedTasks,
          pending: pendingTasks,
          inProgress: inProgressTasks,
          completionRate,
        },
      },
      recentProjects,
      recentTasks,
    });
  } catch (error) {
    logger.error('Dashboard error:', error);
    return errorResponse(res, 'Failed to fetch dashboard data.', 500);
  }
};

module.exports = { getDashboard };
