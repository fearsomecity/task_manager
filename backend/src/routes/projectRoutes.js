const express = require('express');
const router = express.Router();
const {
  getProjects,
  createProject,
  getProject,
  updateProject,
  deleteProject,
  addMember,
  removeMember
} = require('../controllers/projectController');
const { getProjectTasks, createTask } = require('../controllers/taskController');
const { protect, checkProjectAccess } = require('../middleware/auth');

// All project routes require auth
router.use(protect);

router.route('/')
  .get(getProjects)
  .post(createProject);

router.route('/:id')
  .get(checkProjectAccess(['admin', 'member']), getProject)
  .put(checkProjectAccess(['admin']), updateProject)
  .delete(checkProjectAccess(['admin']), deleteProject); // internal check will restrict to owner for delete

router.route('/:id/members')
  .post(checkProjectAccess(['admin']), addMember);

router.route('/:id/members/:userId')
  .delete(checkProjectAccess(['admin']), removeMember);

// Nesting task routes in project routes
router.route('/:id/tasks')
  .get(checkProjectAccess(['admin', 'member']), getProjectTasks)
  .post(checkProjectAccess(['admin']), createTask);

module.exports = router;
