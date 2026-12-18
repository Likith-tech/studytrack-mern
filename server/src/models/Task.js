const mongoose = require('mongoose');

const PRIORITIES = ['low', 'medium', 'high'];
const STATUSES = ['todo', 'in-progress', 'done'];

/**
 * One study task belonging to one user.
 * The `user` field is how we make sure students only ever see
 * and change their own tasks.
 */
const taskSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [120, 'Title must be at most 120 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1000, 'Description must be at most 1000 characters'],
    },
    subject: {
      type: String,
      trim: true,
      default: 'General',
      maxlength: [60, 'Subject must be at most 60 characters'],
    },
    priority: {
      type: String,
      enum: { values: PRIORITIES, message: 'Priority must be low, medium or high' },
      default: 'medium',
    },
    status: {
      type: String,
      enum: { values: STATUSES, message: 'Status must be todo, in-progress or done' },
      default: 'todo',
    },
    dueDate: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Task', taskSchema);
module.exports.PRIORITIES = PRIORITIES;
module.exports.STATUSES = STATUSES;
