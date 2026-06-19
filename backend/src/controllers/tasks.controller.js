const { PrismaClient } = require('@prisma/client');
const { successResponse, errorResponse, paginatedResponse } = require('../utils/response');
const logger = require('../utils/logger');

const prisma = new PrismaClient();

const getAllTasks = async (req, res) => {
  try {
    const {
      search, status, priority, projectId,
      page = 1, limit = 10, sortBy = 'createdAt', sortOrder = 'desc',
    } = req.query;

    const where = { userId: req.user.id };
    if (search) where.name = { contains: search, mode: 'insensitive' };
    if (status) where.status = status;
    if (priority) where.priority = priority;
    if (projectId) where.projectId = projectId;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const validSortFields = ['name', 'createdAt', 'updatedAt', 'dueDate', 'priority', 'status'];
    const orderBy = validSortFields.includes(sortBy)
      ? { [sortBy]: sortOrder === 'asc' ? 'asc' : 'desc' }
      : { createdAt: 'desc' };

    const [tasks, total] = await Promise.all([
      prisma.task.findMany({
        where,
        skip,
        take: parseInt(limit),
        orderBy,
        include: {
          project: { select: { id: true, name: true } },
        },
      }),
      prisma.task.count({ where }),
    ]);

    return paginatedResponse(res, tasks, total, page, limit);
  } catch (error) {
    logger.error('Get all tasks error:', error);
    return errorResponse(res, 'Failed to fetch tasks.', 500);
  }
};

const getTaskById = async (req, res) => {
  try {
    const { id } = req.params;

    const task = await prisma.task.findFirst({
      where: { id, userId: req.user.id },
      include: { project: { select: { id: true, name: true } } },
    });

    if (!task) return errorResponse(res, 'Task not found.', 404);

    return successResponse(res, { task });
  } catch (error) {
    logger.error('Get task by id error:', error);
    return errorResponse(res, 'Failed to fetch task.', 500);
  }
};

const createTask = async (req, res) => {
  try {
    const { name, description, priority, status, dueDate, projectId } = req.body;

    // Ensure project belongs to user
    const project = await prisma.project.findFirst({
      where: { id: projectId, userId: req.user.id },
    });
    if (!project) return errorResponse(res, 'Project not found.', 404);

    const task = await prisma.task.create({
      data: {
        name,
        description,
        priority: priority || 'MEDIUM',
        status: status || 'PENDING',
        dueDate: dueDate ? new Date(dueDate) : null,
        projectId,
        userId: req.user.id,
      },
      include: { project: { select: { id: true, name: true } } },
    });

    logger.info(`Task created: ${task.id} by user ${req.user.id}`);
    return successResponse(res, { task }, 'Task created successfully.', 201);
  } catch (error) {
    logger.error('Create task error:', error);
    return errorResponse(res, 'Failed to create task.', 500);
  }
};

const updateTask = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, priority, status, dueDate, projectId } = req.body;

    const existing = await prisma.task.findFirst({ where: { id, userId: req.user.id } });
    if (!existing) return errorResponse(res, 'Task not found.', 404);

    if (projectId && projectId !== existing.projectId) {
      const project = await prisma.project.findFirst({
        where: { id: projectId, userId: req.user.id },
      });
      if (!project) return errorResponse(res, 'Target project not found.', 404);
    }

    const task = await prisma.task.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(description !== undefined && { description }),
        ...(priority !== undefined && { priority }),
        ...(status !== undefined && { status }),
        ...(dueDate !== undefined && { dueDate: dueDate ? new Date(dueDate) : null }),
        ...(projectId !== undefined && { projectId }),
      },
      include: { project: { select: { id: true, name: true } } },
    });

    logger.info(`Task updated: ${id} by user ${req.user.id}`);
    return successResponse(res, { task }, 'Task updated successfully.');
  } catch (error) {
    logger.error('Update task error:', error);
    return errorResponse(res, 'Failed to update task.', 500);
  }
};

const deleteTask = async (req, res) => {
  try {
    const { id } = req.params;

    const existing = await prisma.task.findFirst({ where: { id, userId: req.user.id } });
    if (!existing) return errorResponse(res, 'Task not found.', 404);

    await prisma.task.delete({ where: { id } });

    logger.info(`Task deleted: ${id} by user ${req.user.id}`);
    return successResponse(res, null, 'Task deleted successfully.');
  } catch (error) {
    logger.error('Delete task error:', error);
    return errorResponse(res, 'Failed to delete task.', 500);
  }
};

module.exports = { getAllTasks, getTaskById, createTask, updateTask, deleteTask };
