const { PrismaClient } = require('@prisma/client');
const { successResponse, errorResponse, paginatedResponse } = require('../utils/response');
const logger = require('../utils/logger');

const prisma = new PrismaClient();

const getAllProjects = async (req, res) => {
  try {
    const { search, status, page = 1, limit = 10, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;

    const where = { userId: req.user.id };

    if (search) {
      where.name = { contains: search, mode: 'insensitive' };
    }

    if (status) {
      where.status = status;
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const validSortFields = ['name', 'createdAt', 'updatedAt', 'startDate', 'endDate', 'status'];
    const orderBy = validSortFields.includes(sortBy)
      ? { [sortBy]: sortOrder === 'asc' ? 'asc' : 'desc' }
      : { createdAt: 'desc' };

    const [projects, total] = await Promise.all([
      prisma.project.findMany({
        where,
        skip,
        take: parseInt(limit),
        orderBy,
        include: {
          _count: { select: { tasks: true } },
          tasks: {
            select: { status: true },
          },
        },
      }),
      prisma.project.count({ where }),
    ]);

    const projectsWithStats = projects.map((p) => {
      const { tasks, _count, ...rest } = p;
      const completedTasks = tasks.filter((t) => t.status === 'COMPLETED').length;
      return {
        ...rest,
        taskCount: _count.tasks,
        completedTaskCount: completedTasks,
      };
    });

    return paginatedResponse(res, projectsWithStats, total, page, limit);
  } catch (error) {
    logger.error('Get all projects error:', error);
    return errorResponse(res, 'Failed to fetch projects.', 500);
  }
};

const getProjectById = async (req, res) => {
  try {
    const { id } = req.params;

    const project = await prisma.project.findFirst({
      where: { id, userId: req.user.id },
      include: {
        tasks: {
          orderBy: { createdAt: 'desc' },
        },
        _count: { select: { tasks: true } },
      },
    });

    if (!project) {
      return errorResponse(res, 'Project not found.', 404);
    }

    return successResponse(res, { project });
  } catch (error) {
    logger.error('Get project by id error:', error);
    return errorResponse(res, 'Failed to fetch project.', 500);
  }
};

const createProject = async (req, res) => {
  try {
    const { name, description, status, startDate, endDate } = req.body;

    const project = await prisma.project.create({
      data: {
        name,
        description,
        status: status || 'NOT_STARTED',
        startDate: startDate ? new Date(startDate) : null,
        endDate: endDate ? new Date(endDate) : null,
        userId: req.user.id,
      },
    });

    logger.info(`Project created: ${project.id} by user ${req.user.id}`);
    return successResponse(res, { project }, 'Project created successfully.', 201);
  } catch (error) {
    logger.error('Create project error:', error);
    return errorResponse(res, 'Failed to create project.', 500);
  }
};

const updateProject = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, status, startDate, endDate } = req.body;

    const existing = await prisma.project.findFirst({
      where: { id, userId: req.user.id },
    });

    if (!existing) {
      return errorResponse(res, 'Project not found.', 404);
    }

    const project = await prisma.project.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(description !== undefined && { description }),
        ...(status !== undefined && { status }),
        ...(startDate !== undefined && { startDate: startDate ? new Date(startDate) : null }),
        ...(endDate !== undefined && { endDate: endDate ? new Date(endDate) : null }),
      },
    });

    logger.info(`Project updated: ${id} by user ${req.user.id}`);
    return successResponse(res, { project }, 'Project updated successfully.');
  } catch (error) {
    logger.error('Update project error:', error);
    return errorResponse(res, 'Failed to update project.', 500);
  }
};

const deleteProject = async (req, res) => {
  try {
    const { id } = req.params;

    const existing = await prisma.project.findFirst({
      where: { id, userId: req.user.id },
    });

    if (!existing) {
      return errorResponse(res, 'Project not found.', 404);
    }

    await prisma.project.delete({ where: { id } });

    logger.info(`Project deleted: ${id} by user ${req.user.id}`);
    return successResponse(res, null, 'Project deleted successfully.');
  } catch (error) {
    logger.error('Delete project error:', error);
    return errorResponse(res, 'Failed to delete project.', 500);
  }
};

module.exports = {
  getAllProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
};
