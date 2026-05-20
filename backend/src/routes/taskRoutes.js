const express = require('express');
const router = express.Router();
const { updateTask, deleteTask, getMyTasks } = require('../controllers/taskController');
const { protect } = require('../middleware/auth');

// All task routes require auth
router.use(protect);

router.get('/my', getMyTasks);
router.put('/:id', updateTask);
router.delete('/:id', deleteTask);

module.exports = router;
