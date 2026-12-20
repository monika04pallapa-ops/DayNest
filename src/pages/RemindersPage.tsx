import React, { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  Bell,
  BellRing,
  BellOff,
  CheckCircle2,
  Circle,
  AlarmClock,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useToast } from '../context/ToastContext';
import { useNotifications } from '../context/NotificationContext';
import { formatReadableDate, formatTime12h, getLocalDateStr, WEEKDAY_NAMES } from '../lib/dateUtils';
import { ConfirmModal } from '../components/ConfirmModal';
import { EmptyState } from '../components/EmptyState';
import type { CalendarEvent, Reminder, Task } from '../types';

export function RemindersPage() {
  const { showToast } = useToast();
  const { permission, supported, requestPermission } = useNotifications();

  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Reminder | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Reminder | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [reminderType, setReminderType] = useState<'study' | 'task' | 'event' | 'custom'>('study');
  const [linkedTaskId, setLinkedTaskId] = useState('');
  const [linkedEventId, setLinkedEventId] = useState('');
  const [remindDate, setRemindDate] = useState(getLocalDateStr());
  const [remindTime, setRemindTime] = useState('09:00');
  const [recurrence, setRecurrence] = useState<'once' | 'daily' | 'weekly' | 'monthly' | 'custom_weekdays'>('once');
  const [weekdays, setWeekdays] = useState<number[]>([1, 3, 5]);
  const [saving, setSaving] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      const [remRes, taskRes, calRes] = await Promise.all([
        apiRequest<{ reminders: Reminder[] }>('/api/reminders'),
        apiRequest<{ tasks: Task[] }>('/api/tasks'),
        apiRequest<{ events: CalendarEvent[] }>('/api/calendar'),
      ]);
      setReminders(remRes.reminders);
      setTasks(taskRes.tasks);
      setEvents(calRes.events);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load reminders', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setDescription('');
    setReminderType('study');
    setLinkedTaskId('');
    setLinkedEventId('');
    setRemindDate(getLocalDateStr());
    setRemindTime('09:00');
    setRecurrence('once');
    setWeekdays([1, 3, 5]);
    setModalOpen(true);
  };

  const openEdit = (r: Reminder) => {
    setEditing(r);
    setTitle(r.title);
    setDescription(r.description);
    setReminderType(r.reminder_type);
    setLinkedTaskId(r.linked_task_id || '');
    setLinkedEventId(r.linked_event_id || '');
    setRemindDate(r.remind_date);
    setRemindTime(r.remind_time);
    setRecurrence(r.recurrence);
    setWeekdays(r.weekdays || []);
    setModalOpen(true);
  };

  const toggleWeekday = (day: number) => {
    setWeekdays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort()
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        reminder_type: reminderType,
        linked_task_id: reminderType === 'task' && linkedTaskId ? linkedTaskId : null,
        linked_event_id: reminderType === 'event' && linkedEventId ? linkedEventId : null,
        remind_date: remindDate,
        remind_time: remindTime,
        recurrence,
        weekdays: recurrence === 'custom_weekdays' ? weekdays : [],
      };
      if (editing) {
        await apiRequest(`/api/reminders/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('Reminder updated.', 'success');
      } else {
        await apiRequest('/api/reminders', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('Reminder created!', 'success');
      }
      setModalOpen(false);
      loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save reminder', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleComplete = async (r: Reminder) => {
    try {
      await apiRequest(`/api/reminders/${r.id}`, {
        method: 'PUT',
        body: JSON.stringify({ is_completed: !r.is_completed }),
      });
      loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update reminder', 'error');
    }
  };

  const handleSnooze = async (r: Reminder, minutes: number) => {
    try {
      await apiRequest(`/api/reminders/${r.id}/snooze`, {
        method: 'POST',
        body: JSON.stringify({ minutes }),
      });
      showToast(`Snoozed "${r.title}" for ${minutes} minutes.`, 'info');
      loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to snooze reminder', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await apiRequest(`/api/reminders/${deleteTarget.id}`, { method: 'DELETE' });
      showToast('Reminder deleted.', 'info');
      setDeleteTarget(null);
      loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete reminder', 'error');
    }
  };

  const handleRequestNotifications = async () => {
    const res = await requestPermission();
    if (res === 'granted') {
      showToast('Browser notifications enabled!', 'success');
    } else if (res === 'denied') {
      showToast('Browser notifications are blocked in your browser settings.', 'error');
    } else if (res === 'unsupported') {
      showToast('This browser does not support desktop notifications.', 'error');
    }
  };

  const activeReminders = reminders.filter((r) => !r.is_completed);
  const completedReminders = reminders.filter((r) => r.is_completed);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold">Reminders</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Task, calendar event, and study reminders with real browser notification support.
          </p>
        </div>
        <button onClick={openCreate} className="dn-btn-primary px-4 py-2.5 text-sm inline-flex items-center gap-2 self-start sm:self-auto">
          <Plus className="w-4 h-4" />
          <span>New Reminder</span>
        </button>
      </div>

      {/* Real Browser Notification Permission Card */}
      <div className="dn-card p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
            style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
          >
            {permission === 'granted' ? (
              <BellRing className="w-5 h-5" />
            ) : (
              <BellOff className="w-5 h-5" />
            )}
          </div>
          <div>
            <div className="text-sm font-bold">
              Browser Notification Status:{' '}
              <span className="capitalize" style={{ color: 'var(--accent)' }}>
                {permission}
              </span>
            </div>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {permission === 'granted'
                ? 'Desktop notifications are active while DayNest is open.'
                : permission === 'denied'
                  ? 'Notifications were denied in browser settings. In-app toast alerts will still appear while DayNest is open.'
                  : !supported
                    ? 'Your browser does not support Web Notifications API.'
                    : 'Grant permission so DayNest can deliver real browser notifications when reminders are due.'}
            </p>
          </div>
        </div>
        {supported && permission !== 'granted' && (
          <button onClick={handleRequestNotifications} className="dn-btn-primary px-4 py-2 text-xs shrink-0">
            Enable Browser Notifications
          </button>
        )}
      </div>

      {loading ? (
        <div className="dn-card h-44 animate-pulse opacity-60" />
      ) : reminders.length === 0 ? (
        <EmptyState
          mascot="capybara"
          icon={<Bell className="w-6 h-6" />}
          title="No reminders set"
          description="Set one-time, daily, weekly, or custom weekday reminders for study sessions, tasks, or events."
          action={
            <button onClick={openCreate} className="dn-btn-primary px-4 py-2 text-sm">
              Create First Reminder
            </button>
          }
        />
      ) : (
        <div className="space-y-6">
          <section className="space-y-2.5">
            <h2 className="text-base font-bold">Active Reminders ({activeReminders.length})</h2>
            {activeReminders.length === 0 ? (
              <div className="dn-card p-5 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
                All reminders completed!
              </div>
            ) : (
              activeReminders.map((r) => (
                <div key={r.id} className="dn-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <button
                      onClick={() => handleComplete(r)}
                      className="mt-0.5"
                      style={{ color: 'var(--accent)' }}
                      title="Mark completed"
                    >
                      <Circle className="w-5 h-5" />
                    </button>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm sm:text-base font-bold">{r.title}</span>
                        <span
                          className="text-[11px] font-semibold uppercase px-2 py-0.5 rounded-full"
                          style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
                        >
                          {r.reminder_type}
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded-full capitalize" style={{ backgroundColor: 'var(--bg-muted)' }}>
                          {r.recurrence === 'custom_weekdays'
                            ? r.weekdays.map((d) => WEEKDAY_NAMES[d]).join(', ')
                            : r.recurrence}
                        </span>
                      </div>
                      {r.description && (
                        <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                          {r.description}
                        </p>
                      )}
                      <div className="text-xs mt-1.5" style={{ color: 'var(--text-muted)' }}>
                        {formatReadableDate(r.remind_date)} at {formatTime12h(r.remind_time)}
                        {r.snoozed_until && (
                          <span className="ml-2 font-semibold" style={{ color: 'var(--accent)' }}>
                            · Snoozed until {new Date(r.snoozed_until).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      onClick={() => handleSnooze(r, 15)}
                      className="dn-btn-secondary px-2.5 py-1.5 text-xs inline-flex items-center gap-1"
                      title="Snooze 15 minutes"
                    >
                      <AlarmClock className="w-3.5 h-3.5" />
                      +15m
                    </button>
                    <button
                      onClick={() => handleSnooze(r, 60)}
                      className="dn-btn-secondary px-2.5 py-1.5 text-xs"
                    >
                      +1h
                    </button>
                    <button
                      onClick={() => openEdit(r)}
                      className="dn-btn-secondary p-1.5"
                      title="Edit"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setDeleteTarget(r)}
                      className="p-1.5 rounded-xl text-rose-500 hover:bg-rose-500/10"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </section>

          {completedReminders.length > 0 && (
            <section className="space-y-2.5">
              <h2 className="text-base font-bold">Completed ({completedReminders.length})</h2>
              {completedReminders.map((r) => (
                <div key={r.id} className="dn-card p-3.5 flex items-center justify-between gap-3 opacity-75">
                  <div className="flex items-center gap-3">
                    <button onClick={() => handleComplete(r)} style={{ color: 'var(--accent)' }}>
                      <CheckCircle2 className="w-5 h-5" />
                    </button>
                    <div>
                      <div className="text-sm font-semibold line-through">{r.title}</div>
                      <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        {formatReadableDate(r.remind_date)} · {formatTime12h(r.remind_time)}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => setDeleteTarget(r)}
                    className="p-1.5 rounded-xl text-rose-500 hover:bg-rose-500/10"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </section>
          )}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <form onSubmit={handleSave} className="dn-card max-w-md w-full p-6 animate-fade-in">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold">{editing ? 'Edit Reminder' : 'New Reminder'}</h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 opacity-60 hover:opacity-100">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold block mb-1" style={{ color: 'var(--text-secondary)' }}>
                  Reminder Type
                </label>
                <select
                  value={reminderType}
                  onChange={(e) => setReminderType(e.target.value as typeof reminderType)}
                  className="dn-input w-full px-3.5 py-2 text-sm"
                >
                  <option value="study">Study Reminder</option>
                  <option value="task">Task Reminder</option>
                  <option value="event">Calendar Event Reminder</option>
                  <option value="custom">Custom Reminder</option>
                </select>
              </div>

              {reminderType === 'task' && tasks.length > 0 && (
                <div>
                  <label className="text-xs font-semibold block mb-1" style={{ color: 'var(--text-secondary)' }}>
                    Link to Task (Optional)
                  </label>
                  <select
                    value={linkedTaskId}
                    onChange={(e) => {
                      const id = e.target.value;
                      setLinkedTaskId(id);
                      const found = tasks.find((t) => t.id === id);
                      if (found && !title) setTitle(`Task: ${found.title}`);
                    }}
                    className="dn-input w-full px-3.5 py-2 text-sm"
                  >
                    <option value="">-- Select task --</option>
                    {tasks.filter((t) => !t.is_completed).map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {reminderType === 'event' && events.length > 0 && (
                <div>
                  <label className="text-xs font-semibold block mb-1" style={{ color: 'var(--text-secondary)' }}>
                    Link to Event (Optional)
                  </label>
                  <select
                    value={linkedEventId}
                    onChange={(e) => {
                      const id = e.target.value;
                      setLinkedEventId(id);
                      const found = events.find((ev) => ev.id === id);
                      if (found && !title) setTitle(`Event: ${found.title}`);
                    }}
                    className="dn-input w-full px-3.5 py-2 text-sm"
                  >
                    <option value="">-- Select event --</option>
                    {events.map((ev) => (
                      <option key={ev.id} value={ev.id}>
                        {ev.title} ({ev.event_date})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="text-xs font-semibold block mb-1" style={{ color: 'var(--text-secondary)' }}>
                  Title *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Practice DSA problems"
                  className="dn-input w-full px-3.5 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold block mb-1" style={{ color: 'var(--text-secondary)' }}>
                    Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={remindDate}
                    onChange={(e) => setRemindDate(e.target.value)}
                    className="dn-input w-full px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold block mb-1" style={{ color: 'var(--text-secondary)' }}>
                    Time *
                  </label>
                  <input
                    type="time"
                    required
                    value={remindTime}
                    onChange={(e) => setRemindTime(e.target.value)}
                    className="dn-input w-full px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold block mb-1" style={{ color: 'var(--text-secondary)' }}>
                  Repeat Schedule
                </label>
                <select
                  value={recurrence}
                  onChange={(e) => setRecurrence(e.target.value as typeof recurrence)}
                  className="dn-input w-full px-3.5 py-2 text-sm"
                >
                  <option value="once">One-time</option>
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="custom_weekdays">Custom Weekdays</option>
                </select>
              </div>

              {recurrence === 'custom_weekdays' && (
                <div>
                  <label className="text-xs font-semibold block mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                    Select Weekdays
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {WEEKDAY_NAMES.map((name, idx) => {
                      const active = weekdays.includes(idx);
                      return (
                        <button
                          key={name}
                          type="button"
                          onClick={() => toggleWeekday(idx)}
                          className="px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all"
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
                  Notes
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
                {saving ? 'Saving...' : editing ? 'Save Reminder' : 'Create Reminder'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Reminder"
        message={`Delete reminder "${deleteTarget?.title}"?`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
