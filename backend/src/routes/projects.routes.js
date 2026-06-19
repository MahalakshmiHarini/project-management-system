const express = require('express');
const { body, query } = require('express-validator');
const {
  getAllProjects, getProjectById, createProject, updateProject, deleteProject,
} = require('../controllers/projects.controller');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

const router = express.Router();

const projectValidation = [
  body('name').trim().notEmpty().withMessage('Project name is required.')
    .isLength({ max: 200 }).withMessage('Name must be under 200 characters.'),
  body('description').optional().trim()
    .isLength({ max: 2000 }).withMessage('Description must be under 2000 characters.'),
  body('status').optional()
    .isIn(['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED']).withMessage('Invalid status value.'),
  body('startDate').optional({ nullable: true })
    .isISO8601().withMessage('Start date must be a valid date.'),
  body('endDate').optional({ nullable: true })
    .isISO8601().withMessage('End date must be a valid date.'),
];

router.use(authenticate);

router.get('/', getAllProjects);
router.get('/:id', getProjectById);
router.post('/', projectValidation, validate, createProject);
router.put('/:id', projectValidation, validate, updateProject);
router.delete('/:id', deleteProject);

module.exports = router;
