import { useCallback, useEffect, useState } from 'react';
import api, { errorMessage } from '../api/axios';
import StatsCards from '../components/StatsCards';
import TaskForm from '../components/TaskForm';

const STATUS_LABELS = { todo: 'To do', 'in-progress': 'In progress', done: 'Done' };

function formatDate(value) {
  if (!value) return 'No due date';
  return new Date(value).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function isOverdue(task) {
  return task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'done';
}

function isDueToday(task) {
  if (!task.dueDate || task.status === 'done') return false;
  const due = new Date(task.dueDate);
  const today = new Date();
  return (
    due.getFullYear() === today.getFullYear() &&
    due.getMonth() === today.getMonth() &&
    due.getDate() === today.getDate()
  );
}

/**
 * Main page after login: dashboard stats, filters, the task list,
 * and create / edit / delete actions. Every change goes through the
 * API first, then the list and stats are reloaded so the screen
 * always shows what is really stored in MongoDB.
 */
export default function Dashboard() {
  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState(null);
  const [filters, setFilters] = useState({
    status: '',
    priority: '',
    subject: '',
    search: '',
    sort: 'createdAt:desc', // "field:order", sent to the API as two params
  });
  const [subjects, setSubjects] = useState([]); // for the subject dropdown
  const [editing, setEditing] = useState(null); // task being edited, or null
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadTasks = useCallback(async () => {
    const params = {};
    if (filters.status) params.status = filters.status;
    if (filters.priority) params.priority = filters.priority;
    if (filters.subject) params.subject = filters.subject;
    if (filters.search.trim()) params.search = filters.search.trim();
    const [sort, order] = filters.sort.split(':');
    params.sort = sort;
    params.order = order;
    const { data } = await api.get('/tasks', { params });
    setTasks(data);
  }, [filters]);

  const loadStats = useCallback(async () => {
    const { data } = await api.get('/tasks/stats');
    setStats(data);
  }, []);

  // Subject dropdown options come from ALL of the user's tasks,
  // so the list does not shrink while a subject filter is active.
  const loadSubjects = useCallback(async () => {
    const { data } = await api.get('/tasks');
    setSubjects([...new Set(data.map((task) => task.subject))].sort());
  }, []);

  const refresh = useCallback(async () => {
    setError('');
    try {
      await Promise.all([loadTasks(), loadStats(), loadSubjects()]);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [loadTasks, loadStats, loadSubjects]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function handleCreate(values) {
    try {
      await api.post('/tasks', values);
    } catch (err) {
      throw new Error(errorMessage(err));
    }
    setShowForm(false);
    await refresh();
  }

  async function handleUpdate(values) {
    try {
      await api.put(`/tasks/${editing._id}`, values);
    } catch (err) {
      throw new Error(errorMessage(err));
    }
    setEditing(null);
    await refresh();
  }

  async function handleDelete(task) {
    const confirmed = window.confirm(`Delete "${task.title}"? This cannot be undone.`);
    if (!confirmed) return;
    try {
      await api.delete(`/tasks/${task._id}`);
      await refresh();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  // Quick status change from the dropdown on each task card.
  async function handleStatusChange(task, status) {
    try {
      await api.put(`/tasks/${task._id}`, { status });
      await refresh();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <main className="page">
      <div className="page-header">
        <div>
          <h1>My study tasks</h1>
          <p className="muted">Plan, track and finish your study work.</p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setEditing(null);
            setShowForm((prev) => !prev);
          }}
        >
          {showForm ? 'Close' : '+ New task'}
        </button>
      </div>

      <StatsCards stats={stats} />

      {error && <p className="alert alert-error">{error}</p>}

      {showForm && (
        <TaskForm submitLabel="Create task" onSubmit={handleCreate} onCancel={() => setShowForm(false)} />
      )}
      {editing && (
        <TaskForm
          key={editing._id}
          initial={editing}
          submitLabel="Save changes"
          onSubmit={handleUpdate}
          onCancel={() => setEditing(null)}
        />
      )}

      <section className="card filters" aria-label="Filter tasks">
        <input
          type="search"
          placeholder="Search title, subject or description…"
          value={filters.search}
          onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
        />
        <select
          value={filters.status}
          onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value }))}
          aria-label="Filter by status"
        >
          <option value="">All statuses</option>
          <option value="todo">To do</option>
          <option value="in-progress">In progress</option>
          <option value="done">Done</option>
        </select>
        <select
          value={filters.priority}
          onChange={(e) => setFilters((prev) => ({ ...prev, priority: e.target.value }))}
          aria-label="Filter by priority"
        >
          <option value="">All priorities</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
        <select
          value={filters.subject}
          onChange={(e) => setFilters((prev) => ({ ...prev, subject: e.target.value }))}
          aria-label="Filter by subject"
        >
          <option value="">All subjects</option>
          {subjects.map((subject) => (
            <option key={subject} value={subject}>
              {subject}
            </option>
          ))}
        </select>
        <select
          value={filters.sort}
          onChange={(e) => setFilters((prev) => ({ ...prev, sort: e.target.value }))}
          aria-label="Sort tasks"
        >
          <option value="createdAt:desc">Newest first</option>
          <option value="createdAt:asc">Oldest first</option>
          <option value="dueDate:asc">Due date: soonest first</option>
          <option value="dueDate:desc">Due date: latest first</option>
          <option value="priority:desc">Priority: high to low</option>
          <option value="priority:asc">Priority: low to high</option>
        </select>
      </section>

      {loading ? (
        <p className="muted center">Loading your tasks…</p>
      ) : tasks.length === 0 ? (
        <div className="card empty">
          {stats && stats.total > 0 ? (
            <>
              <p>No tasks match your current filters.</p>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() =>
                  setFilters({ status: '', priority: '', subject: '', search: '', sort: 'createdAt:desc' })
                }
              >
                Clear filters
              </button>
            </>
          ) : (
            <p>
              No tasks yet. Click <strong>+ New task</strong> to add your first study task.
            </p>
          )}
        </div>
      ) : (
        <ul className="task-list">
          {tasks.map((task) => (
            <li key={task._id} className={`card task-card${task.status === 'done' ? ' task-done' : ''}`}>
              <div className="task-main">
                <h3>{task.title}</h3>
                {task.description && <p className="muted">{task.description}</p>}
                <p className="task-meta">
                  <span className="badge">{task.subject}</span>
                  <span className={`badge priority-${task.priority}`}>{task.priority} priority</span>
                  <span className={isOverdue(task) ? 'overdue-text' : ''}>
                    Due: {formatDate(task.dueDate)}
                    {isOverdue(task) ? ' (overdue)' : isDueToday(task) ? ' (due today)' : ''}
                  </span>
                </p>
              </div>
              <div className="task-actions">
                <select
                  value={task.status}
                  onChange={(e) => handleStatusChange(task, e.target.value)}
                  aria-label={`Status of ${task.title}`}
                >
                  {Object.entries(STATUS_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => {
                    setShowForm(false);
                    setEditing(task);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                >
                  Edit
                </button>
                <button type="button" className="btn btn-danger-ghost" onClick={() => handleDelete(task)}>
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
