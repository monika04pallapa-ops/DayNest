import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Search,
  CheckCircle2,
  Circle,
  Pencil,
  Trash2,
  Calendar,
  Clock,
  Tag,
  X,
  CheckSquare,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useToast } from '../context/ToastContext';
import { formatReadableDate, formatTime12h, getLocalDateStr } from '../lib/dateUtils';
import { ConfirmModal } from '../components/ConfirmModal';
import { EmptyState } from '../components/EmptyState';
import type { Priority, Task } from '../types';

const PRIORITY_BADGE: Record<Priority, { label: string; cls: string }> = {
  high: { label: 'High Priority', cls: 'bg-rose-500/12 text-rose-500 border-rose-500/25' },
  medium: { label: 'Medium Priority', cls: 'bg-amber-500/12 text-amber-600 dark:text-amber-400 border-amber-500/25' },
  low: { label: 'Low Priority', cls: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/25' },
};

export function TodosPage() {
  const { showToast } = useToast();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<'all' | Priority>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'priority' | 'due_date' | 'newest' | 'title'>('priority');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Task | null>(null);

  // Form fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [dueTime, setDueTime] = useState('');
  const [priority, setPriority] = useState<Priority>('medium');
  const [category, setCategory] = useState('Personal');
  const [saving, setSaving] = useState(false);

  const fetchTasks = useCallback(async () => {
    try {
      const data = await apiRequest<{ tasks: Task[] }>('/api/tasks');
      setTasks(data.tasks);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load tasks', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const categories = useMemo(() => {
    const set = new Set(tasks.map((t) => t.category).filter(Boolean));
    return ['all', ...Array.from(set)];
  }, [tasks]);

  const openCreateModal = () => {
    setEditingTask(null);
    setTitle('');
    setDescription('');
    setDueDate(getLocalDateStr());
    setDueTime('');
    setPriority('medium');
    setCategory('Personal');
    setModalOpen(true);
  };

  const openEditModal = (task: Task) => {
    setEditingTask(task);
    setTitle(task.title);
    setDescription(task.description);
    setDueDate(task.due_date || '');
    setDueTime(task.due_time || '');
    setPriority(task.priority);
    setCategory(task.category);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        due_date: dueDate || null,
        due_time: dueTime || null,
        priority,
        category: category.trim() || 'General',
      };
      if (editingTask) {
        await apiRequest(`/api/tasks/${editingTask.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('Task updated.', 'success');
      } else {
        await apiRequest('/api/tasks', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('Task created!', 'success');
      }
      setModalOpen(false);
      fetchTasks();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save task', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (task: Task) => {
    try {
      await apiRequest(`/api/tasks/${task.id}`, {
        method: 'PUT',
        body: JSON.stringify({ is_completed: !task.is_completed }),
      });
      fetchTasks();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to toggle task', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await apiRequest(`/api/tasks/${deleteTarget.id}`, { method: 'DELETE' });
      showToast('Task deleted.', 'info');
      setDeleteTarget(null);
      fetchTasks();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete task', 'error');
    }
  };

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = tasks.filter((t) => {
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
      if (categoryFilter !== 'all' && t.category !== categoryFilter) return false;
      if (
        q &&
        !t.title.toLowerCase().includes(q) &&
        !t.description.toLowerCase().includes(q) &&
        !t.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    const pRank: Record<Priority, number> = { high: 1, medium: 2, low: 3 };
    return [...list].sort((a, b) => {
      if (sortBy === 'priority') {
        if (pRank[a.priority] !== pRank[b.priority]) return pRank[a.priority] - pRank[b.priority];
        return (a.due_date || '9999-12-31').localeCompare(b.due_date || '9999-12-31');
      }
      if (sortBy === 'due_date') {
        return (a.due_date || '9999-12-31').localeCompare(b.due_date || '9999-12-31');
      }
      if (sortBy === 'title') {
        return a.title.localeCompare(b.title);
      }
      return b.created_at.localeCompare(a.created_at);
    });
  }, [tasks, search, priorityFilter, categoryFilter, sortBy]);

  const pendingTasks = filteredAndSorted.filter((t) => !t.is_completed);
  const completedTasks = filteredAndSorted.filter((t) => t.is_completed);

  const renderTaskRow = (task: Task) => {
    const badge = PRIORITY_BADGE[task.priority];
    return (
      <div
        key={task.id}
        className="dn-card p-4 flex items-start gap-3.5 transition-all"
        style={{ opacity: task.is_completed ? 0.78 : 1 }}
      >
        <button
          onClick={() => handleToggle(task)}
          className="mt-0.5 shrink-0 transition-transform hover:scale-110"
          style={{ color: task.is_completed ? 'var(--accent)' : 'var(--text-muted)' }}
          aria-label={task.is_completed ? 'Mark pending' : 'Mark completed'}
        >
          {task.is_completed ? <CheckCircle2 className="w-5 h-5" /> : <Circle className="w-5 h-5" />}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3
              className={`text-sm sm:text-base font-semibold ${
                task.is_completed ? 'line-through' : ''
              }`}
            >
              {task.title}
            </h3>
            <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${badge.cls}`}>
              {badge.label}
            </span>
          </div>

          {task.description && (
            <p className="text-xs sm:text-sm mt-1 whitespace-pre-wrap" style={{ color: 'var(--text-secondary)' }}>
              {task.description}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3 mt-2.5 text-xs" style={{ color: 'var(--text-muted)' }}>
            {task.category && (
              <span
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-medium"
                style={{ backgroundColor: 'var(--bg-muted)', color: 'var(--text-secondary)' }}
              >
                <Tag className="w-3 h-3" />
                {task.category}
              </span>
            )}
            {task.due_date && (
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                {formatReadableDate(task.due_date)}
              </span>
            )}
            {task.due_time && (
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {formatTime12h(task.due_time)}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => openEditModal(task)}
            className="p-2 rounded-xl hover:opacity-80"
            style={{ backgroundColor: 'var(--bg-muted)' }}
            title="Edit task"
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            onClick={() => setDeleteTarget(task)}
            className="p-2 rounded-xl text-rose-500 hover:bg-rose-500/10"
            title="Delete task"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold">To-Do List</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Organize daily tasks by priority, schedule, and category. Tasks with due dates sync with Calendar.
          </p>
        </div>
        <button
          onClick={openCreateModal}
          className="dn-btn-primary px-4 py-2.5 text-sm inline-flex items-center gap-2 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>New Task</span>
        </button>
      </div>

      {/* Filters & Search */}
      <div className="dn-card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks..."
            className="dn-input w-full pl-10 pr-3.5 py-2 text-sm"
          />
        </div>

        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value as 'all' | Priority)}
          className="dn-input px-3.5 py-2 text-sm"
        >
          <option value="all">All Priorities</option>
          <option value="high">High Priority</option>
          <option value="medium">Medium Priority</option>
          <option value="low">Low Priority</option>
        </select>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="dn-input px-3.5 py-2 text-sm"
        >
          {categories.map((c) => (
            <option key={c} value={c}>
              {c === 'all' ? 'All Categories' : c}
            </option>
          ))}
        </select>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
          className="dn-input px-3.5 py-2 text-sm"
        >
          <option value="priority">Sort: Priority</option>
          <option value="due_date">Sort: Due Date</option>
          <option value="newest">Sort: Newest First</option>
          <option value="title">Sort: Title (A-Z)</option>
        </select>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="dn-card h-20 animate-pulse opacity-60" />
          ))}
        </div>
      ) : tasks.length === 0 ? (
        <EmptyState
          mascot="cat"
          icon={<CheckSquare className="w-6 h-6" />}
          title="No tasks yet"
          description="Create your first task to start organizing your day with priorities and due dates."
          action={
            <button onClick={openCreateModal} className="dn-btn-primary px-4 py-2 text-sm">
              Create First Task
            </button>
          }
        />
      ) : (
        <div className="space-y-8">
          {/* Pending Section */}
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold">Pending Tasks</h2>
              <span
                className="text-xs font-bold px-2.5 py-0.5 rounded-full"
                style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
              >
                {pendingTasks.length}
              </span>
            </div>
            {pendingTasks.length === 0 ? (
              <div className="dn-card p-6 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
                No pending tasks match your filters. Great job!
              </div>
            ) : (
              <div className="space-y-2.5">{pendingTasks.map(renderTaskRow)}</div>
            )}
          </section>

          {/* Completed Section */}
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold">Completed Tasks</h2>
              <span
                className="text-xs font-bold px-2.5 py-0.5 rounded-full"
                style={{ backgroundColor: 'var(--bg-muted)', color: 'var(--text-secondary)' }}
              >
                {completedTasks.length}
              </span>
            </div>
            {completedTasks.length === 0 ? (
              <div className="dn-card p-6 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
                Completed tasks will appear here.
              </div>
            ) : (
              <div className="space-y-2.5">{completedTasks.map(renderTaskRow)}</div>
            )}
          </section>
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <form onSubmit={handleSave} className="dn-card max-w-lg w-full p-6 animate-fade-in">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold">{editingTask ? 'Edit Task' : 'New Task'}</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg opacity-60 hover:opacity-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3.5">
              <div>
                <label className="text-xs font-semibold block mb-1" style={{ color: 'var(--text-secondary)' }}>
                  Title *
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="What needs to be done?"
                  className="dn-input w-full px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1" style={{ color: 'var(--text-secondary)' }}>
                  Description & Notes
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Add helpful context or sub-steps..."
                  className="dn-input w-full px-3.5 py-2 text-sm resize-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold block mb-1" style={{ color: 'var(--text-secondary)' }}>
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="dn-input w-full px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold block mb-1" style={{ color: 'var(--text-secondary)' }}>
                    Specific Time
                  </label>
                  <input
                    type="time"
                    value={dueTime}
                    onChange={(e) => setDueTime(e.target.value)}
                    className="dn-input w-full px-3.5 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold block mb-1" style={{ color: 'var(--text-secondary)' }}>
                    Priority Level
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as Priority)}
                    className="dn-input w-full px-3.5 py-2 text-sm"
                  >
                    <option value="high">High Priority</option>
                    <option value="medium">Medium Priority</option>
                    <option value="low">Low Priority</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold block mb-1" style={{ color: 'var(--text-secondary)' }}>
                    Category / Label
                  </label>
                  <input
                    type="text"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="Personal, Work, Study..."
                    className="dn-input w-full px-3.5 py-2 text-sm"
                  />
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="dn-btn-secondary px-4 py-2 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || !title.trim()}
                className="dn-btn-primary px-5 py-2 text-sm"
              >
                {saving ? 'Saving...' : editingTask ? 'Save Changes' : 'Create Task'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Task"
        message={`Are you sure you want to delete "${deleteTarget?.title}"? This action cannot be undone.`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
