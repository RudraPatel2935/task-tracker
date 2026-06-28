import { useEffect, useMemo, useState } from 'react';

const emptyForm = {
  title: '',
  description: '',
  status: 'todo',
  dueDate: '',
};

const statusLabels = {
  todo: 'To do',
  'in-progress': 'In progress',
  done: 'Done',
};

const apiBase = import.meta.env.VITE_API_URL || '';

async function readResponseBody(response) {
  const contentType = response.headers.get('content-type') || '';

  if (!contentType.includes('application/json')) {
    const text = await response.text();
    return text ? { message: text } : null;
  }

  const text = await response.text();
  if (!text) {
    return null;
  }

  try {
    return JSON.parse(text);
  } catch {
    return { message: text };
  }
}

function App() {
  const [tasks, setTasks] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [filters, setFilters] = useState({ status: 'all', sort: 'newest', search: '' });

  useEffect(() => {
    loadTasks();
  }, [filters.status, filters.sort]);

  async function loadTasks() {
    setLoading(true);
    setError('');

    try {
      const params = new URLSearchParams();

      if (filters.status !== 'all') {
        params.set('status', filters.status);
      }

      if (filters.sort) {
        params.set('sort', filters.sort);
      }

      if (filters.search.trim()) {
        params.set('search', filters.search.trim());
      }

      const response = await fetch(`${apiBase}/api/tasks?${params.toString()}`);
      if (!response.ok) {
        throw new Error('Failed to load tasks');
      }

      const data = (await readResponseBody(response)) || [];
      setTasks(data);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  function handleFilterChange(event) {
    const { name, value } = event.target;
    setFilters((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!form.title.trim()) {
      setError('Title is required');
      return;
    }

    setSaving(true);
    setError('');

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      status: form.status,
      dueDate: form.dueDate || null,
    };

    try {
      const response = await fetch(
        editingId ? `${apiBase}/api/tasks/${editingId}` : `${apiBase}/api/tasks`,
        {
          method: editingId ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );

      const data = (await readResponseBody(response)) || {};

      if (!response.ok) {
        throw new Error(data.message || 'Unable to save task');
      }

      setSuccess(editingId ? 'Task updated successfully' : 'Task created successfully');
      setForm(emptyForm);
      setEditingId(null);
      await loadTasks();
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  function handleEdit(task) {
    setEditingId(task._id);
    setForm({
      title: task.title || '',
      description: task.description || '',
      status: task.status || 'todo',
      dueDate: task.dueDate ? task.dueDate.slice(0, 10) : '',
    });
    setError('');
    setSuccess('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleDelete(taskId) {
    const confirmed = window.confirm('Delete this task?');
    if (!confirmed) {
      return;
    }

    try {
      const response = await fetch(`${apiBase}/api/tasks/${taskId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const data = (await readResponseBody(response)) || {};
        throw new Error(data.message || 'Unable to delete task');
      }

      setSuccess('Task deleted successfully');
      await loadTasks();
    } catch (deleteError) {
      setError(deleteError.message);
    }
  }

  function clearForm() {
    setForm(emptyForm);
    setEditingId(null);
    setError('');
    setSuccess('');
  }

  const stats = useMemo(() => {
    const total = tasks.length;
    const done = tasks.filter((task) => task.status === 'done').length;
    const pending = total - done;

    return { total, done, pending };
  }, [tasks]);

  return (
    <div className="page">
      <main className="container">
        <header className="hero">
          <div>
            <p className="eyebrow">Task Tracker</p>
            <h1>Simple task management</h1>
            <p className="hero-text">
              Create, update, filter, and remove tasks with a clean interface and instant updates.
            </p>
          </div>

          <div className="stats">
            <div>
              <span>Total</span>
              <strong>{stats.total}</strong>
            </div>
            <div>
              <span>Pending</span>
              <strong>{stats.pending}</strong>
            </div>
            <div>
              <span>Done</span>
              <strong>{stats.done}</strong>
            </div>
          </div>
        </header>

        <section className="panel">
          <form className="task-form" onSubmit={handleSubmit}>
            <div className="field">
              <label htmlFor="title">Title</label>
              <input
                id="title"
                name="title"
                type="text"
                value={form.title}
                onChange={handleChange}
                placeholder="Enter task title"
                maxLength={100}
              />
            </div>

            <div className="field">
              <label htmlFor="description">Description</label>
              <textarea
                id="description"
                name="description"
                rows="3"
                value={form.description}
                onChange={handleChange}
                placeholder="Optional details"
                maxLength={300}
              />
            </div>

            <div className="grid">
              <div className="field">
                <label htmlFor="status">Status</label>
                <select id="status" name="status" value={form.status} onChange={handleChange}>
                  <option value="todo">To do</option>
                  <option value="in-progress">In progress</option>
                  <option value="done">Done</option>
                </select>
              </div>

              <div className="field">
                <label htmlFor="dueDate">Due date</label>
                <input
                  id="dueDate"
                  name="dueDate"
                  type="date"
                  value={form.dueDate}
                  onChange={handleChange}
                />
              </div>
            </div>

            {error ? <p className="message error">{error}</p> : null}
            {success ? <p className="message success">{success}</p> : null}

            <div className="actions">
              <button className="primary" type="submit" disabled={saving}>
                {saving ? 'Saving...' : editingId ? 'Update Task' : 'Add Task'}
              </button>

              {editingId ? (
                <button className="secondary" type="button" onClick={clearForm}>
                  Cancel
                </button>
              ) : null}
            </div>
          </form>
        </section>

        <section className="panel list-panel">
          <div className="list-toolbar">
            <div className="field compact">
              <label htmlFor="search">Search</label>
              <input
                id="search"
                name="search"
                type="text"
                value={filters.search}
                onChange={handleFilterChange}
                onBlur={loadTasks}
                placeholder="Search by title"
              />
            </div>

            <div className="field compact">
              <label htmlFor="statusFilter">Filter</label>
              <select id="statusFilter" name="status" value={filters.status} onChange={handleFilterChange}>
                <option value="all">All tasks</option>
                <option value="todo">To do</option>
                <option value="in-progress">In progress</option>
                <option value="done">Done</option>
              </select>
            </div>

            <div className="field compact">
              <label htmlFor="sort">Sort</label>
              <select id="sort" name="sort" value={filters.sort} onChange={handleFilterChange}>
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
              </select>
            </div>
          </div>

          {loading ? <p className="empty-state">Loading tasks...</p> : null}

          {!loading && tasks.length === 0 ? (
            <p className="empty-state">No tasks found. Add your first task above.</p>
          ) : null}

          <div className="task-list">
            {tasks.map((task) => (
              <article className="task-card" key={task._id}>
                <div className="task-card-header">
                  <div>
                    <h3>{task.title}</h3>
                    <p className="task-description">{task.description || 'No description provided'}</p>
                  </div>
                  <span className={`status-badge ${task.status}`}>{statusLabels[task.status]}</span>
                </div>

                <div className="task-meta">
                  <span>Created {new Date(task.createdAt).toLocaleDateString()}</span>
                  <span>
                    Due {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'Not set'}
                  </span>
                </div>

                <div className="card-actions">
                  <button type="button" onClick={() => handleEdit(task)}>
                    Edit
                  </button>
                  <button type="button" className="danger" onClick={() => handleDelete(task._id)}>
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;