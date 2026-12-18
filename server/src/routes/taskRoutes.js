const express = require('express');
const {
  getTasks,
  getTaskStats,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
} = require('../controllers/taskController');
const { protect } = require('../middleware/auth');

const router = express.Router();

// Every task route requires a logged-in user.
router.use(protect);

router.route('/').get(getTasks).post(createTask);
// /stats must be registered before /:id, otherwise Express would
// treat the word "stats" as a task id.
router.get('/stats', getTaskStats);
router.route('/:id').get(getTaskById).put(updateTask).delete(deleteTask);

module.exports = router;
