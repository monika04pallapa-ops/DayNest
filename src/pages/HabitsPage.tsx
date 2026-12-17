import React, { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  Repeat,
  CheckCircle2,
  Circle,
  Flame,
  Pause,
  Play,
  Pencil,
  Trash2,
  X,
  Trophy,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useToast } from '../context/ToastContext';
import { formatTime12h, getLocalDateStr, WEEKDAY_NAMES } from '../lib/dateUtils';
import { ConfirmModal } from '../components/ConfirmModal';
import { EmptyState } from '../components/EmptyState';
import type { Habit } from '../types';

export function HabitsPage() {
  const { showToast } = useToast();
  const todayStr = getLocalDateStr();

  const [habits, setHabits] = useState<Habit[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Habit | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Habit | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Personal');
  const [reminderTime, setReminderTime] = useState('09:00');
  const [frequency, setFrequency] = useState<'daily' | 'weekdays'>('daily');
  const [weekdays, setWeekdays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [saving, setSaving] = useState(false);

  const loadHabits = useCallback(async () => {
    try {
      const data = await apiRequest<{ habits: Habit[] }>(
        `/api/habits?date=${encodeURIComponent(todayStr)}`
      );
      setHabits(data.habits);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load habits', 'error');
    } finally {
      setLoading(false);
    }
  }, [todayStr, showToast]);

  useEffect(() => {
    loadHabits();
  }, [loadHabits]);

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setDescription('');
    setCategory('Personal');
    setReminderTime('09:00');
    setFrequency('daily');
    setWeekdays([1, 2, 3, 4, 5]);
    setModalOpen(true);
  };

  const openEdit = (h: Habit) => {
    setEditing(h);
    setTitle(h.title);
    setDescription(h.description);
    setCategory(h.category);
    setReminderTime(h.reminder_time || '');
    setFrequency(h.frequency);
    setWeekdays(h.weekdays);
    setModalOpen(true);
  };

  const toggleWeekday = (d: number) => {
    setWeekdays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d].sort()));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        category: category.trim() || 'Personal',
        reminder_time: reminderTime || null,
        frequency,
        weekdays: frequency === 'daily' ? [0, 1, 2, 3, 4, 5, 6] : weekdays,
        localDate: todayStr,
      };
      if (editing) {
        const res = await apiRequest<{ habits: Habit[] }>(`/api/habits/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setHabits(res.habits);
        showToast('Habit updated.', 'success');
      } else {
        const res = await apiRequest<{ habits: Habit[] }>('/api/habits', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setHabits(res.habits);
        showToast('Daily habit created!', 'success');
      }
      setModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save habit', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleDay = async (habitId: string, targetDate = todayStr) => {
    try {
      const res = await apiRequest<{ habits: Habit[] }>(`/api/habits/${habitId}/toggle`, {
        method: 'POST',
        body: JSON.stringify({ date: targetDate, today: todayStr }),
      });
      setHabits(res.habits);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to toggle habit', 'error');
    }
  };

  const handlePauseResume = async (h: Habit) => {
    try {
      const nextStatus = h.status === 'active' ? 'paused' : 'active';
      const res = await apiRequest<{ habits: Habit[] }>(`/api/habits/${h.id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: nextStatus, localDate: todayStr }),
      });
      setHabits(res.habits);
      showToast(nextStatus === 'paused' ? 'Habit paused.' : 'Habit resumed!', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update status', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await apiRequest(`/api/habits/${deleteTarget.id}`, { method: 'DELETE' });
      setHabits((prev) => prev.filter((h) => h.id !== deleteTarget.id));
      setDeleteTarget(null);
      showToast('Habit deleted.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete habit', 'error');
    }
  };

  const todaysHabits = habits.filter((h) => h.status === 'active' && h.isScheduledToday);
  const otherActiveHabits = habits.filter((h) => h.status === 'active' && !h.isScheduledToday);
  const pausedHabits = habits.filter((h) => h.status === 'paused');

  const todayDoneCount = todaysHabits.filter((h) => h.completedToday).length;

  const renderHabitCard = (h: Habit) => (
    <div key={h.id} className="dn-card p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <button
            onClick={() => handleToggleDay(h.id, todayStr)}
            disabled={h.status === 'paused'}
            className="mt-0.5 transition-transform hover:scale-110 disabled:opacity-40"
            style={{ color: h.completedToday ? 'var(--accent)' : 'var(--text-muted)' }}
            title={h.completedToday ? 'Completed today (click to undo)' : 'Mark completed for today'}
          >
            {h.completedToday ? <CheckCircle2 className="w-6 h-6" /> : <Circle className="w-6 h-6" />}
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className={`text-base font-bold ${h.completedToday ? 'line-through opacity-75' : ''}`}>
                {h.title}
              </h3>
              <span
                className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
                style={{ backgroundColor: 'var(--bg-muted)', color: 'var(--text-secondary)' }}
              >
                {h.category}
              </span>
              {h.status === 'paused' && (
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-500">
                  Paused
                </span>
              )}
            </div>
            {h.description && (
              <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                {h.description}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-3 mt-2 text-xs" style={{ color: 'var(--text-muted)' }}>
              <span>
                {h.frequency === 'daily'
                  ? 'Every day'
                  : h.weekdays.map((d) => WEEKDAY_NAMES[d]).join(', ')}
              </span>
              {h.reminder_time && <span>· Reminder {formatTime12h(h.reminder_time)}</span>}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 self-end sm:self-start">
          <span
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold"
            style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
          >
            <Flame className="w-3.5 h-3.5" />
            {h.currentStreak}d
          </span>
          <span
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold"
            style={{ backgroundColor: 'var(--bg-muted)', color: 'var(--text-secondary)' }}
            title="Best streak"
          >
            <Trophy className="w-3.5 h-3.5" />
            {h.bestStreak}d
          </span>
          <button
            onClick={() => handlePauseResume(h)}
            className="dn-btn-secondary p-1.5"
            title={h.status === 'active' ? 'Pause habit' : 'Resume habit'}
          >
            {h.status === 'active' ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
          <button onClick={() => openEdit(h)} className="dn-btn-secondary p-1.5" title="Edit habit">
            <Pencil className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setDeleteTarget(h)}
            className="p-1.5 rounded-xl text-rose-500 hover:bg-rose-500/10"
            title="Delete habit"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 7-day strip + weekly & monthly progress */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="md:col-span-6 flex items-center gap-1.5">
          {h.weeklyDates.map((day) => {
            const [y, m, d] = day.date.split('-').map(Number);
            const label = WEEKDAY_NAMES[new Date(y, m - 1, d).getDay()].slice(0, 2);
            return (
              <button
                key={day.date}
                onClick={() => handleToggleDay(h.id, day.date)}
                title={`${day.date} (${day.completed ? 'Completed' : 'Not completed'})`}
                className="flex-1 py-1.5 rounded-lg text-center text-[11px] font-bold border transition-all"
                style={
                  day.completed
                    ? {
                        backgroundColor: 'var(--accent)',
                        color: 'var(--accent-fg)',
                        borderColor: 'var(--accent)',
                      }
                    : {
                        backgroundColor: 'var(--bg-muted)',
                        color: 'var(--text-secondary)',
                        borderColor: day.date === todayStr ? 'var(--accent)' : 'transparent',
                      }
                }
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="md:col-span-6 grid grid-cols-2 gap-3 text-xs">
          <div>
            <div className="flex justify-between mb-1">
              <span style={{ color: 'var(--text-secondary)' }}>7-Day</span>
              <span className="font-bold">{h.weeklyProgress}%</span>
            </div>
            <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-muted)' }}>
              <div
                className="h-full rounded-full"
                style={{ width: `${h.weeklyProgress}%`, backgroundColor: 'var(--accent)' }}
              />
            </div>
          </div>
          <div>
            <div className="flex justify-between mb-1">
              <span style={{ color: 'var(--text-secondary)' }}>30-Day</span>
              <span className="font-bold">{h.monthlyProgress}%</span>
            </div>
            <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-muted)' }}>
              <div
                className="h-full rounded-full"
                style={{ width: `${h.monthlyProgress}%`, backgroundColor: 'var(--accent)' }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold">Daily Habits</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Each day has its own completion record ({todayStr}) and resets automatically every local midnight.
          </p>
        </div>
        <button onClick={openCreate} className="dn-btn-primary px-4 py-2.5 text-sm inline-flex items-center gap-2 self-start sm:self-auto">
          <Plus className="w-4 h-4" />
          <span>New Habit</span>
        </button>
      </div>

      {/* Today summary */}
      <div className="dn-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
            Today&apos;s Completion ({todayStr})
          </div>
          <div className="text-2xl font-extrabold mt-1">
            {todayDoneCount} / {todaysHabits.length} habits completed today
          </div>
        </div>
        <div className="w-full sm:w-56">
          <div className="h-2.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-muted)' }}>
            <div
              className="h-full rounded-full dn-progress-animated"
              style={{
                width: `${
                  todaysHabits.length > 0 ? Math.round((todayDoneCount / todaysHabits.length) * 100) : 0
                }%`,
                backgroundColor: 'var(--accent)',
              }}
            />
          </div>
        </div>
      </div>

      {loading ? (
        <div className="dn-card h-44 animate-pulse opacity-60" />
      ) : habits.length === 0 ? (
        <EmptyState
          mascot="cat"
          icon={<Repeat className="w-6 h-6" />}
          title="No daily habits yet"
          description="Build consistent routines like Study Python, Read a book, Exercise, or Drink water."
          action={
            <button onClick={openCreate} className="dn-btn-primary px-4 py-2 text-sm">
              Create First Habit
            </button>
          }
        />
      ) : (
        <div className="space-y-6">
          <section className="space-y-3">
            <h2 className="text-base font-bold">Scheduled Today ({todaysHabits.length})</h2>
            {todaysHabits.length === 0 ? (
              <div className="dn-card p-5 text-sm text-center" style={{ color: 'var(--text-muted)' }}>
                No active habits scheduled for today.
              </div>
            ) : (
              todaysHabits.map(renderHabitCard)
            )}
          </section>

          {otherActiveHabits.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-base font-bold">Other Scheduled Days ({otherActiveHabits.length})</h2>
              {otherActiveHabits.map(renderHabitCard)}
            </section>
          )}

          {pausedHabits.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-base font-bold">Paused Habits ({pausedHabits.length})</h2>
              {pausedHabits.map(renderHabitCard)}
            </section>
          )}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <form onSubmit={handleSave} className="dn-card max-w-md w-full p-6 animate-fade-in">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold">{editing ? 'Edit Habit' : 'Create Daily Habit'}</h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 opacity-60 hover:opacity-100">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold block mb-1" style={{ color: 'var(--text-secondary)' }}>
                  Habit Title *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Study Python 30 mins"
                  className="dn-input w-full px-3.5 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold block mb-1" style={{ color: 'var(--text-secondary)' }}>
                    Category
                  </label>
                  <input
                    type="text"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="dn-input w-full px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold block mb-1" style={{ color: 'var(--text-secondary)' }}>
                    Reminder Time
                  </label>
                  <input
                    type="time"
                    value={reminderTime}
                    onChange={(e) => setReminderTime(e.target.value)}
                    className="dn-input w-full px-3.5 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1" style={{ color: 'var(--text-secondary)' }}>
                  Repeat Frequency
                </label>
                <select
                  value={frequency}
                  onChange={(e) => setFrequency(e.target.value as 'daily' | 'weekdays')}
                  className="dn-input w-full px-3.5 py-2 text-sm"
                >
                  <option value="daily">Every Day</option>
                  <option value="weekdays">Selected Weekdays</option>
                </select>
              </div>
              {frequency === 'weekdays' && (
                <div>
                  <label className="text-xs font-semibold block mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                    Choose Weekdays
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {WEEKDAY_NAMES.map((name, idx) => {
                      const active = weekdays.includes(idx);
                      return (
                        <button
                          key={name}
                          type="button"
                          onClick={() => toggleWeekday(idx)}
                          className="px-2.5 py-1 rounded-lg text-xs font-semibold border"
                          style={
                            active
                              ? {
                                  backgroundColor: 'var(--accent)',
                                  color: 'var(--accent-fg)',
                                  borderColor: 'var(--accent)',
                                }
                              : { borderColor: 'var(--border-subtle)' }
                          }
                        >
                          {name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              <div>
                <label className="text-xs font-semibold block mb-1" style={{ color: 'var(--text-secondary)' }}>
                  Description
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="dn-input w-full px-3.5 py-2 text-sm resize-none"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setModalOpen(false)} className="dn-btn-secondary px-4 py-2 text-sm">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="dn-btn-primary px-4 py-2 text-sm">
                {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Habit'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Habit"
        message={`Delete "${deleteTarget?.title}" and its completion history?`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
