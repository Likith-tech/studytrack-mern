const Task = require('../models/Task');
const { PRIORITIES, STATUSES } = require('../models/Task');
const { httpError } = require('../middleware/errorHandler');

/**
 * Every query in this controller includes `user: req.user._id`.
 * That single rule is what stops one student from reading, editing
 * or deleting another student's tasks.
 */

// Validate the fields a client is allowed to send. Returns a clean object.
function validateTaskInput(body, { partial = false } = {}) {
  const data = {};

  if (!partial || body.title !== undefined) {
    if (!body.title || String(body.title).trim() === '') {
      throw httpError(400, 'Title is required');
    }
    data.title = String(body.title).trim();
  }
  if (body.description !== undefined) data.description = String(body.description).trim();
  if (body.subject !== undefined) data.subject = String(body.subject).trim() || 'General';

  if (body.priority !== undefined) {
    if (!PRIORITIES.includes(body.priority)) {
      throw httpError(400, 'Priority must be low, medium or high');
    }
    data.priority = body.priority;
  }
  if (body.status !== undefined) {
    if (!STATUSES.includes(body.status)) {
      throw httpError(400, 'Status must be todo, in-progress or done');
    }
    data.status = body.status;
  }
  if (body.dueDate !== undefined) {
    if (body.dueDate === null || body.dueDate === '') {
      data.dueDate = null;
    } else {
      const date = new Date(body.dueDate);
      if (Number.isNaN(date.getTime())) {
        throw httpError(400, 'Due date must be a valid date');
      }
      data.dueDate = date;
    }
  }
  return data;
}

const SORT_FIELDS = ['dueDate', 'priority', 'createdAt'];
const PRIORITY_RANK = { low: 1, medium: 2, high: 3 };

// Escape user text before putting it inside a RegExp, so characters
// like "." or "*" in a search are treated as plain text.
function escapeRegExp(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * GET /api/tasks  (protected)
 * List the logged-in user's tasks.
 * Optional query filters: ?status=todo&priority=high&subject=Maths&search=algebra
 * Optional sorting: ?sort=dueDate|priority|createdAt&order=asc|desc
 * Default sort is newest first (createdAt desc), as before.
 * Invalid filter/sort/order values are rejected with 400.
 */
async function getTasks(req, res, next) {
  try {
    const filter = { user: req.user._id };
    const { status, priority, subject, search, sort = 'createdAt', order = 'desc' } = req.query;

    if (status !== undefined) {
      if (!STATUSES.includes(status)) throw httpError(400, 'Invalid status filter');
      filter.status = status;
    }
    if (priority !== undefined) {
      if (!PRIORITIES.includes(priority)) throw httpError(400, 'Invalid priority filter');
      filter.priority = priority;
    }
    if (subject) {
      // Exact subject match, but case-insensitive ("maths" matches "Maths").
      filter.subject = new RegExp(`^${escapeRegExp(String(subject).trim())}$`, 'i');
    }
    if (search) {
      // Case-insensitive search across title, description and subject.
      const pattern = new RegExp(escapeRegExp(search), 'i');
      filter.$or = [{ title: pattern }, { description: pattern }, { subject: pattern }];
    }
    if (!SORT_FIELDS.includes(sort)) {
      throw httpError(400, 'Sort must be dueDate, priority or createdAt');
    }
    if (!['asc', 'desc'].includes(order)) {
      throw httpError(400, 'Order must be asc or desc');
    }

    const tasks = await Task.find(filter);

    // Sort in JavaScript (lists are student-sized, no pagination yet).
    // This lets priority sort by importance (low < medium < high)
    // instead of alphabetically, and keeps tasks with no due date last.
    const direction = order === 'asc' ? 1 : -1;
    tasks.sort((a, b) => {
      if (sort === 'priority') {
        return (PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]) * direction;
      }
      if (sort === 'dueDate') {
        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1; // no due date always goes last
        if (!b.dueDate) return -1;
        return (a.dueDate - b.dueDate) * direction;
      }
      return (a.createdAt - b.createdAt) * direction;
    });

    res.json(tasks);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/tasks/stats  (protected)
 * Dashboard numbers: totals, counts by status and priority, overdue,
 * due-today and completion percentage.
 * "Overdue"  = due date is in the past and the task is not done.
 * "Due today" = due date falls on today's calendar date (server time)
 *               and the task is not done.
 * "Completion percentage" = done tasks / total tasks x 100, rounded
 *               to a whole number (0 when there are no tasks).
 */
async function getTaskStats(req, res, next) {
  try {
    const tasks = await Task.find({ user: req.user._id }).select('status priority dueDate');
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfTomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);

    const stats = {
      total: tasks.length,
      byStatus: { todo: 0, 'in-progress': 0, done: 0 },
      byPriority: { low: 0, medium: 0, high: 0 },
      overdue: 0,
      dueToday: 0,
      completionPercentage: 0,
    };

    for (const task of tasks) {
      stats.byStatus[task.status] += 1;
      stats.byPriority[task.priority] += 1;
      if (task.dueDate && task.status !== 'done') {
        if (task.dueDate < now) stats.overdue += 1;
        if (task.dueDate >= startOfToday && task.dueDate < startOfTomorrow) {
          stats.dueToday += 1;
        }
      }
    }

    if (stats.total > 0) {
      stats.completionPercentage = Math.round((stats.byStatus.done / stats.total) * 100);
    }

    res.json(stats);
  } catch (error) {
    next(error);
  }
}

/** GET /api/tasks/:id  (protected) */
async function getTaskById(req, res, next) {
  try {
    const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
    if (!task) throw httpError(404, 'Task not found');
    res.json(task);
  } catch (error) {
    next(error);
  }
}

/** POST /api/tasks  (protected) */
async function createTask(req, res, next) {
  try {
    const data = validateTaskInput(req.body || {});
    const task = await Task.create({ ...data, user: req.user._id });
    res.status(201).json(task);
  } catch (error) {
    next(error);
  }
}

/** PUT /api/tasks/:id  (protected) */
async function updateTask(req, res, next) {
  try {
    const data = validateTaskInput(req.body || {}, { partial: true });
    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      data,
      { new: true, runValidators: true }
    );
    if (!task) throw httpError(404, 'Task not found');
    res.json(task);
  } catch (error) {
    next(error);
  }
}

/** DELETE /api/tasks/:id  (protected) */
async function deleteTask(req, res, next) {
  try {
    const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!task) throw httpError(404, 'Task not found');
    res.json({ message: 'Task deleted', id: task._id });
  } catch (error) {
    next(error);
  }
}

module.exports = { getTasks, getTaskStats, getTaskById, createTask, updateTask, deleteTask };
