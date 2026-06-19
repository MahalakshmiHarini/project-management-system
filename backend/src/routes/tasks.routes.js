const express = require('express');
const { body } = require('express-validator');
const {
  getAllTasks, getTaskById, createTask, updateTask, deleteTask,
} = require('../controllers/tasks.controller');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

const router = express.Router();

const taskValidation = [
  body('name').trim().notEmpty().withMessage('Task name is required.')
    .isLength({ max: 200 }).withMessage('Name must be under 200 characters.'),
  body('description').optional().trim()
    .isLength({ max: 2000 }).withMessage('Description must be under 2000 characters.'),
  body('priority').optional()
    .isIn(['LOW', 'MEDIUM', 'HIGH']).withMessage('Invalid priority. Use LOW, MEDIUM, or HIGH.'),
  body('status').optional()
    .isIn(['PENDING', 'IN_PROGRESS', 'COMPLETED']).withMessage('Invalid status value.'),
  body('dueDate').optional({ nullable: true })
    .isISO8601().withMessage('Due date must be a valid date.'),
  body('projectId').notEmpty().withMessage('Project ID is required.'),
];

const updateTaskValidation = [
  body('name').optional().trim().notEmpty().withMessage('Task name cannot be empty.')
    .isLength({ max: 200 }).withMessage('Name must be under 200 characters.'),
  body('description').optional({ nullable: true }).trim(),
  body('priority').optional()
    .isIn(['LOW', 'MEDIUM', 'HIGH']).withMessage('Invalid priority.'),
  body('status').optional()
    .isIn(['PENDING', 'IN_PROGRESS', 'COMPLETED']).withMessage('Invalid status.'),
  body('dueDate').optional({ nullable: true })
    .isISO8601().withMessage('Due date must be a valid date.'),
];

router.use(authenticate);

router.get('/', getAllTasks);
router.get('/:id', getTaskById);
router.post('/', taskValidation, validate, createTask);
router.put('/:id', updateTaskValidation, validate, updateTask);
router.delete('/:id', deleteTask);

module.exports = router;
