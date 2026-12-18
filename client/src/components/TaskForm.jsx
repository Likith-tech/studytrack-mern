import { useState } from 'react';

const EMPTY = {
  title: '',
  description: '',
  subject: '',
  priority: 'medium',
  status: 'todo',
  dueDate: '',
};

/**
 * Form used both for creating a task and editing an existing one.
 * The parent passes `initial` values when editing, and receives the
 * cleaned values through onSubmit. Basic validation happens here;
 * the server validates again (never trust the client alone).
 */
export default function TaskForm({ initial, onSubmit, onCancel, submitLabel }) {
  const [form, setForm] = useState(() => ({
    ...EMPTY,
    ...initial,
    // <input type="date"> needs yyyy-mm-dd, not a full ISO timestamp.
    dueDate: initial?.dueDate ? String(initial.dueDate).slice(0, 10) : '',
  }));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (form.title.trim() === '') {
      setError('Title is required.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      await onSubmit({
        title: form.title.trim(),
        description: form.description.trim(),
        subject: form.subject.trim() || 'General',
        priority: form.priority,
        status: form.status,
        dueDate: form.dueDate || null,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="card task-form" onSubmit={handleSubmit}>
      <h2>{submitLabel}</h2>
      {error && <p className="alert alert-error">{error}</p>}

      <label>
        Title *
        <input
          name="title"
          value={form.title}
          onChange={handleChange}
          placeholder="e.g. Revise algebra chapter 4"
          maxLength={120}
          required
        />
      </label>

      <label>
        Description
        <textarea
          name="description"
          value={form.description}
          onChange={handleChange}
          placeholder="What exactly needs to be done?"
          rows={3}
          maxLength={1000}
        />
      </label>

      <div className="form-row">
        <label>
          Subject
          <input
            name="subject"
            value={form.subject}
            onChange={handleChange}
            placeholder="e.g. Maths"
            maxLength={60}
          />
        </label>
        <label>
          Due date
          <input name="dueDate" type="date" value={form.dueDate} onChange={handleChange} />
        </label>
      </div>

      <div className="form-row">
        <label>
          Priority
          <select name="priority" value={form.priority} onChange={handleChange}>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </label>
        <label>
          Status
          <select name="status" value={form.status} onChange={handleChange}>
            <option value="todo">To do</option>
            <option value="in-progress">In progress</option>
            <option value="done">Done</option>
          </select>
        </label>
      </div>

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Saving…' : submitLabel}
        </button>
        {onCancel && (
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
