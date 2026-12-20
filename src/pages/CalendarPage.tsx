import EmptyMascot from "../components/EmptyMascot";
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Calendar as CalendarIcon,
  CheckCircle2,
  Circle,
  FileText,
  Clock,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useToast } from '../context/ToastContext';
import { formatReadableDate, formatTime12h, getLocalDateStr, WEEKDAY_NAMES } from '../lib/dateUtils';
import { ConfirmModal } from '../components/ConfirmModal';
import type { CalendarEvent, Note, Priority, Task } from '../types';

type CalView = 'month' | 'week' | 'day';

type UnifiedEntry =
  | { kind: 'event'; date: string; time: string | null; item: CalendarEvent }
  | { kind: 'task'; date: string; time: string | null; item: Task }
  | { kind: 'note'; date: string; time: string | null; item: Note };

function toDateStr(d: Date) {
  return getLocalDateStr(d);
}

function parseDateStr(s: string) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function CalendarPage() {
  const { showToast } = useToast();
  const todayStr = getLocalDateStr();

  const [view, setView] = useState<CalView>('month');
  const [cursorDate, setCursorDate] = useState<Date>(new Date());
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);

  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [dateNotes, setDateNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);

  // Add/Edit Modal
  const [createType, setCreateType] = useState<'event' | 'task' | 'note' | null>(null);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [detailEntry, setDetailEntry] = useState<UnifiedEntry | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ kind: 'event' | 'task' | 'note'; id: string; title: string } | null>(null);

  // Form states
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [entryDate, setEntryDate] = useState(todayStr);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [category, setCategory] = useState('Event');
  const [priority, setPriority] = useState<Priority>('medium');
  const [offsets, setOffsets] = useState<number[]>([0]);
  const [saving, setSaving] = useState(false);

  const loadCalendar = useCallback(async () => {
    try {
      const data = await apiRequest<{
        events: CalendarEvent[];
        tasks: Task[];
        notes: Note[];
      }>('/api/calendar');
      setEvents(data.events);
      setTasks(data.tasks);
      setDateNotes(data.notes);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load calendar', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadCalendar();
  }, [loadCalendar]);

  const entriesByDate = useMemo(() => {
    const map = new Map<string, UnifiedEntry[]>();
    const add = (date: string, entry: UnifiedEntry) => {
      const list = map.get(date) || [];
      list.push(entry);
      map.set(date, list);
    };

    events.forEach((ev) => add(ev.event_date, { kind: 'event', date: ev.event_date, time: ev.start_time, item: ev }));
    tasks.forEach((t) => {
      if (t.due_date) add(t.due_date, { kind: 'task', date: t.due_date, time: t.due_time, item: t });
    });
    dateNotes.forEach((n) => {
      if (n.note_date) add(n.note_date, { kind: 'note', date: n.note_date, time: null, item: n });
    });

    for (const [, list] of map) {
      list.sort((a, b) => (a.time || '23:59').localeCompare(b.time || '23:59'));
    }
    return map;
  }, [events, tasks, dateNotes]);

  const navigatePeriod = (dir: -1 | 1) => {
    const d = new Date(cursorDate);
    if (view === 'month') d.setMonth(d.getMonth() + dir);
    else if (view === 'week') d.setDate(d.getDate() + dir * 7);
    else d.setDate(d.getDate() + dir);
    setCursorDate(d);
    if (view === 'day') setSelectedDate(toDateStr(d));
  };

  const jumpToToday = () => {
    const now = new Date();
    setCursorDate(now);
    setSelectedDate(toDateStr(now));
  };

  const openCreateModal = (type: 'event' | 'task' | 'note', dateStr = selectedDate) => {
    setEditingEvent(null);
    setOffsets([0]);
    setCreateType(type);
    setTitle('');
    setDescription('');
    setEntryDate(dateStr);
    setStartTime('10:00');
    setEndTime('11:00');
    setCategory(type === 'event' ? 'Event' : type === 'task' ? 'Personal' : 'Daily Note');
    setPriority('medium');
  };

  const openEditEvent = (ev: CalendarEvent) => {
    setDetailEntry(null);
    setEditingEvent(ev);
    setOffsets(ev.notification_offsets ?? [0]);
    setCreateType('event');
    setTitle(ev.title);
    setDescription(ev.description);
    setEntryDate(ev.event_date);
    setStartTime(ev.start_time || '');
    setEndTime(ev.end_time || '');
    setCategory(ev.category);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !createType) return;
    setSaving(true);
    try {
      if (createType === 'event') {
        const body = {
          title: title.trim(),
          description: description.trim(),
          event_date: entryDate,
          start_time: startTime || null,
          end_time: endTime || null,
          category: category.trim() || 'Event',
          notification_offsets: startTime ? offsets : [],
        };
        if (editingEvent) {
          await apiRequest(`/api/calendar/events/${editingEvent.id}`, {
            method: 'PUT',
            body: JSON.stringify(body),
          });
          showToast('Event updated.', 'success');
        } else {
          await apiRequest('/api/calendar/events', {
            method: 'POST',
            body: JSON.stringify(body),
          });
          showToast('Event added to calendar.', 'success');
        }
      } else if (createType === 'task') {
        await apiRequest('/api/tasks', {
          method: 'POST',
          body: JSON.stringify({
            title: title.trim(),
            description: description.trim(),
            due_date: entryDate,
            due_time: startTime || null,
            priority,
            category: category.trim() || 'Personal',
          }),
        });
        showToast('Task scheduled on calendar!', 'success');
      } else if (createType === 'note') {
        await apiRequest('/api/notes', {
          method: 'POST',
          body: JSON.stringify({
            title: title.trim(),
            content: description.trim(),
            category: category.trim() || 'Calendar Note',
            note_date: entryDate,
          }),
        });
        showToast('Date note saved!', 'success');
      }
      setCreateType(null);
      setEditingEvent(null);
      loadCalendar();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save entry', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleTask = async (task: Task) => {
    try {
      await apiRequest(`/api/tasks/${task.id}`, {
        method: 'PUT',
        body: JSON.stringify({ is_completed: !task.is_completed }),
      });
      setDetailEntry(null);
      loadCalendar();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update task', 'error');
    }
  };

  const handleDeleteConfirmed = async () => {
    if (!deleteTarget) return;
    try {
      if (deleteTarget.kind === 'event') {
        await apiRequest(`/api/calendar/events/${deleteTarget.id}`, { method: 'DELETE' });
      } else if (deleteTarget.kind === 'task') {
        await apiRequest(`/api/tasks/${deleteTarget.id}`, { method: 'DELETE' });
      } else {
        await apiRequest(`/api/notes/${deleteTarget.id}`, { method: 'DELETE' });
      }
      showToast('Calendar entry deleted.', 'info');
      setDeleteTarget(null);
      setDetailEntry(null);
      loadCalendar();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete entry', 'error');
    }
  };

  // Month grid dates
  const monthGrid = useMemo(() => {
    const year = cursorDate.getFullYear();
    const month = cursorDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const startOffset = firstDay.getDay();
    const start = new Date(year, month, 1 - startOffset);
    const cells: Date[] = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      cells.push(d);
    }
    return cells;
  }, [cursorDate]);

  // Week grid dates
  const weekGrid = useMemo(() => {
    const d = new Date(cursorDate);
    const start = new Date(d);
    start.setDate(d.getDate() - d.getDay());
    const days: Date[] = [];
    for (let i = 0; i < 7; i++) {
      const x = new Date(start);
      x.setDate(start.getDate() + i);
      days.push(x);
    }
    return days;
  }, [cursorDate]);

  const headerTitle = useMemo(() => {
    if (view === 'month') {
      return cursorDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    }
    if (view === 'week') {
      const first = weekGrid[0];
      const last = weekGrid[6];
      return `${first.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} — ${last.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
    }
    return parseDateStr(selectedDate).toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  }, [view, cursorDate, weekGrid, selectedDate]);

  const upcomingEvents = useMemo(
    () => events.filter((e) => e.event_date >= todayStr).slice(0, 8),
    [events, todayStr]
  );

  const selectedDayEntries = entriesByDate.get(selectedDate) || [];

  const renderEntryChip = (entry: UnifiedEntry, idx: number) => {
    const label = entry.item.title;
    const isTaskDone = entry.kind === 'task' && entry.item.is_completed;
    return (
      <button
        key={`${entry.kind}-${entry.item.id}-${idx}`}
        onClick={(e) => {
          e.stopPropagation();
          setDetailEntry(entry);
        }}
        className={`w-full text-left text-[11px] px-2 py-0.5 rounded-md truncate font-medium transition-opacity hover:opacity-85 ${
          isTaskDone ? 'line-through opacity-60' : ''
        }`}
        style={{
          backgroundColor:
            entry.kind === 'event'
              ? 'var(--accent-soft)'
              : entry.kind === 'task'
                ? 'rgba(245, 158, 11, 0.16)'
                : 'rgba(16, 185, 129, 0.16)',
          color:
            entry.kind === 'event'
              ? 'var(--accent)'
              : entry.kind === 'task'
                ? '#d97706'
                : '#059669',
        }}
      >
        {entry.time ? `${entry.time} ` : ''}
        {label}
      </button>
    );
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold">Calendar</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Monthly, weekly & daily planning with automatic task and note synchronization.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => openCreateModal('event')}
            className="dn-btn-primary px-3.5 py-2 text-xs sm:text-sm inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Add Event</span>
          </button>
          <button
            onClick={() => openCreateModal('task')}
            className="dn-btn-secondary px-3.5 py-2 text-xs sm:text-sm inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Task on Date</span>
          </button>
          <button
            onClick={() => openCreateModal('note')}
            className="dn-btn-secondary px-3.5 py-2 text-xs sm:text-sm inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Date Note</span>
          </button>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="dn-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigatePeriod(-1)}
            className="dn-btn-secondary p-2"
            aria-label="Previous"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button onClick={jumpToToday} className="dn-btn-secondary px-3 py-1.5 text-xs font-semibold">
            Today
          </button>
          <button
            onClick={() => navigatePeriod(1)}
            className="dn-btn-secondary p-2"
            aria-label="Next"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <h2 className="text-base sm:text-lg font-bold ml-2">{headerTitle}</h2>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl" style={{ backgroundColor: 'var(--bg-muted)' }}>
          {(['month', 'week', 'day'] as CalView[]).map((v) => (
            <button
              key={v}
              onClick={() => {
                setView(v);
                if (v === 'day') setCursorDate(parseDateStr(selectedDate));
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all"
              style={
                view === v
                  ? { backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }
                  : { color: 'var(--text-secondary)' }
              }
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="dn-card h-96 animate-pulse opacity-60" />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Calendar Canvas */}
          <div className="xl:col-span-8 dn-card p-4 sm:p-5 overflow-x-auto">
            {view === 'month' && (
              <div className="min-w-[600px]">
                <div className="grid grid-cols-7 gap-1 mb-2">
                  {WEEKDAY_NAMES.map((day) => (
                    <div
                      key={day}
                      className="text-center text-xs font-bold py-1.5"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {day}
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1.5">
                  {monthGrid.map((d) => {
                    const str = toDateStr(d);
                    const inMonth = d.getMonth() === cursorDate.getMonth();
                    const isToday = str === todayStr;
                    const isSelected = str === selectedDate;
                    const dayItems = entriesByDate.get(str) || [];

                    return (
                      <div
                        key={str}
                        onClick={() => setSelectedDate(str)}
                        className="min-h-24 p-1.5 rounded-xl border cursor-pointer transition-all flex flex-col gap-1"
                        style={{
                          opacity: inMonth ? 1 : 0.45,
                          borderColor: isSelected
                            ? 'var(--accent)'
                            : isToday
                              ? 'var(--border-strong)'
                              : 'var(--border-subtle)',
                          backgroundColor: isToday ? 'var(--accent-soft)' : 'transparent',
                        }}
                      >
                        <div className="flex items-center justify-between px-1">
                          <span
                            className={`text-xs font-bold w-6 h-6 flex items-center justify-center rounded-full ${
                              isToday ? 'shadow-xs' : ''
                            }`}
                            style={
                              isToday
                                ? { backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }
                                : undefined
                            }
                          >
                            {d.getDate()}
                          </span>
                          {dayItems.length > 0 && (
                            <span className="text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                              {dayItems.length}
                            </span>
                          )}
                        </div>
                        <div className="space-y-1 overflow-hidden">
                          {dayItems.slice(0, 3).map(renderEntryChip)}
                          {dayItems.length > 3 && (
                            <div className="text-[10px] px-1 font-semibold" style={{ color: 'var(--accent)' }}>
                              +{dayItems.length - 3} more
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {view === 'week' && (
              <div className="grid grid-cols-1 sm:grid-cols-7 gap-2.5">
                {weekGrid.map((d) => {
                  const str = toDateStr(d);
                  const isToday = str === todayStr;
                  const isSelected = str === selectedDate;
                  const dayItems = entriesByDate.get(str) || [];
                  return (
                    <div
                      key={str}
                      onClick={() => setSelectedDate(str)}
                      className="p-3 rounded-xl border min-h-48 cursor-pointer flex flex-col gap-2"
                      style={{
                        borderColor: isSelected ? 'var(--accent)' : 'var(--border-subtle)',
                        backgroundColor: isToday ? 'var(--accent-soft)' : 'transparent',
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
                          {WEEKDAY_NAMES[d.getDay()]}
                        </span>
                        <span
                          className="text-xs font-extrabold w-6 h-6 rounded-full flex items-center justify-center"
                          style={
                            isToday
                              ? { backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }
                              : undefined
                          }
                        >
                          {d.getDate()}
                        </span>
                      </div>
                      <div className="space-y-1.5">
                        {dayItems.length === 0 ? (
                          <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                            Free day
                          </span>
                        ) : (
                          dayItems.map(renderEntryChip)
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {view === 'day' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between pb-3 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                  <h3 className="text-base font-bold">
                    Schedule for {formatReadableDate(selectedDate)}
                  </h3>
                  <button
                    onClick={() => openCreateModal('event', selectedDate)}
                    className="dn-btn-primary px-3 py-1.5 text-xs inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add to this day
                  </button>
                </div>
                {selectedDayEntries.length === 0 ? (
                  <p className="py-10 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
                    Nothing scheduled for {formatReadableDate(selectedDate)}.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {selectedDayEntries.map((entry, idx) => (
                      <div
                        key={`${entry.kind}-${entry.item.id}-${idx}`}
                        onClick={() => setDetailEntry(entry)}
                        className="p-3.5 rounded-xl border cursor-pointer flex items-center justify-between gap-3 hover:opacity-90"
                        style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-muted)' }}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {entry.kind === 'task' ? (
                            entry.item.is_completed ? (
                              <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
                            ) : (
                              <Circle className="w-4 h-4 shrink-0 text-amber-500" />
                            )
                          ) : entry.kind === 'note' ? (
                            <FileText className="w-4 h-4 shrink-0 text-emerald-500" />
                          ) : (
                            <CalendarIcon className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
                          )}
                          <div className="min-w-0">
                            <div className="text-sm font-bold truncate">{entry.item.title}</div>
                            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                              {entry.kind.toUpperCase()}
                              {entry.time ? ` · ${formatTime12h(entry.time)}` : ''}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Panel: Selected Date + Upcoming Events */}
          <div className="xl:col-span-4 space-y-5">
            <div className="dn-card p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-bold">
                  {selectedDate === todayStr ? 'Today' : formatReadableDate(selectedDate)}
                </h3>
                <span className="text-xs font-semibold" style={{ color: 'var(--accent)' }}>
                  {selectedDayEntries.length} items
                </span>
              </div>
              {selectedDayEntries.length === 0 ? (
                <div className="text-center"><EmptyMascot kind="duck" /><p className="text-xs py-4" style={{ color: 'var(--text-muted)' }}>
                  No events, tasks, or notes on this date.
                </p></div>
              ) : (
                <div className="space-y-2">
                  {selectedDayEntries.map((entry, idx) => (
                    <button
                      key={`side-${entry.kind}-${entry.item.id}-${idx}`}
                      onClick={() => setDetailEntry(entry)}
                      className="w-full text-left p-2.5 rounded-xl border flex items-center justify-between gap-2 hover:opacity-90"
                      style={{ borderColor: 'var(--border-subtle)' }}
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold truncate">{entry.item.title}</div>
                        <div className="text-[11px] capitalize" style={{ color: 'var(--text-muted)' }}>
                          {entry.kind} {entry.time ? `· ${formatTime12h(entry.time)}` : ''}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="dn-card p-5">
              <h3 className="text-base font-bold mb-3">Upcoming Events</h3>
              {upcomingEvents.length === 0 ? (
                <p className="text-xs py-3" style={{ color: 'var(--text-muted)' }}>
                  No upcoming events yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {upcomingEvents.map((ev) => (
                    <button
                      key={ev.id}
                      onClick={() =>
                        setDetailEntry({
                          kind: 'event',
                          date: ev.event_date,
                          time: ev.start_time,
                          item: ev,
                        })
                      }
                      className="w-full text-left p-2.5 rounded-xl border flex items-center justify-between gap-2"
                      style={{ borderColor: 'var(--border-subtle)' }}
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold truncate">{ev.title}</div>
                        <div className="text-xs flex items-center gap-1.5 mt-0.5" style={{ color: 'var(--text-muted)' }}>
                          <Clock className="w-3 h-3" />
                          {formatReadableDate(ev.event_date)}
                          {ev.start_time ? ` · ${formatTime12h(ev.start_time)}` : ''}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Create/Edit Modal */}
      {createType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <form onSubmit={handleSave} className="dn-card max-w-md w-full p-6 animate-fade-in max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold">
                {editingEvent
                  ? 'Edit Calendar Event'
                  : createType === 'event'
                    ? 'Add Calendar Event'
                    : createType === 'task'
                      ? 'Add Task to Date'
                      : 'Add Note to Date'}
              </h3>
              <button type="button" onClick={() => setCreateType(null)} className="p-1 opacity-60 hover:opacity-100">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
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
                  className="dn-input w-full px-3.5 py-2 text-sm"
                  placeholder="Enter title..."
                />
              </div>

              <div>
                <label className="text-xs font-semibold block mb-1" style={{ color: 'var(--text-secondary)' }}>
                  Date *
                </label>
                <input
                  type="date"
                  required
                  value={entryDate}
                  onChange={(e) => setEntryDate(e.target.value)}
                  className="dn-input w-full px-3.5 py-2 text-sm"
                />
              </div>

              {createType !== 'note' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold block mb-1" style={{ color: 'var(--text-secondary)' }}>
                      {createType === 'event' ? 'Start Time' : 'Due Time'}
                    </label>
                    <input
                      type="time"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      className="dn-input w-full px-3.5 py-2 text-sm"
                    />
                  </div>
                  {createType === 'event' ? (
                    <div>
                      <label className="text-xs font-semibold block mb-1" style={{ color: 'var(--text-secondary)' }}>
                        End Time
                      </label>
                      <input
                        type="time"
                        value={endTime}
                        onChange={(e) => setEndTime(e.target.value)}
                        className="dn-input w-full px-3.5 py-2 text-sm"
                      />
                    </div>
                  ) : (
                    <div>
                      <label className="text-xs font-semibold block mb-1" style={{ color: 'var(--text-secondary)' }}>
                        Priority
                      </label>
                      <select
                        value={priority}
                        onChange={(e) => setPriority(e.target.value as Priority)}
                        className="dn-input w-full px-3.5 py-2 text-sm"
                      >
                        <option value="high">High</option>
                        <option value="medium">Medium</option>
                        <option value="low">Low</option>
                      </select>
                    </div>
                  )}
                </div>
              )}

              {createType === 'event' && startTime && <fieldset className="space-y-1">
                <legend className="text-xs font-semibold">Remind me</legend>
                <div className="grid grid-cols-2 gap-2">{[0,5,10,15,30,60,1440].map(n => <label key={n} className="flex items-center gap-2 text-xs"><input type="checkbox" checked={offsets.includes(n)} onChange={e => setOffsets(old => e.target.checked ? [...old,n] : old.filter(x => x !== n))}/>{n===0?'At event time':n===60?'1 hour before':n===1440?'1 day before':`${n} min before`}</label>)}</div>
              </fieldset>}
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
                  {createType === 'note' ? 'Note Content' : 'Description'}
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="dn-input w-full px-3.5 py-2 text-sm resize-none"
                />
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setCreateType(null)} className="dn-btn-secondary px-4 py-2 text-sm">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="dn-btn-primary px-4 py-2 text-sm">
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Entry Detail Modal */}
      {detailEntry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="dn-card max-w-md w-full p-6 animate-fade-in">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span
                  className="text-[11px] font-bold uppercase px-2 py-0.5 rounded-full"
                  style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
                >
                  {detailEntry.kind}
                </span>
                <h3 className="text-lg font-bold mt-2">{detailEntry.item.title}</h3>
              </div>
              <button onClick={() => setDetailEntry(null)} className="p-1 opacity-60 hover:opacity-100">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-3 space-y-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
              <div>Date: {formatReadableDate(detailEntry.date)}</div>
              {detailEntry.time && <div>Time: {formatTime12h(detailEntry.time)}</div>}
              {detailEntry.kind === 'event' && detailEntry.item.description && (
                <p className="pt-2">{detailEntry.item.description}</p>
              )}
              {detailEntry.kind === 'task' && detailEntry.item.description && (
                <p className="pt-2">{detailEntry.item.description}</p>
              )}
              {detailEntry.kind === 'note' && detailEntry.item.content && (
                <p className="pt-2 whitespace-pre-wrap">{detailEntry.item.content}</p>
              )}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-end gap-2">
              {detailEntry.kind === 'task' && (
                <button
                  onClick={() => handleToggleTask(detailEntry.item)}
                  className="dn-btn-primary px-3.5 py-2 text-xs"
                >
                  {detailEntry.item.is_completed ? 'Mark Pending' : 'Mark Completed'}
                </button>
              )}
              {detailEntry.kind === 'event' && (
                <button
                  onClick={() => openEditEvent(detailEntry.item)}
                  className="dn-btn-secondary px-3.5 py-2 text-xs inline-flex items-center gap-1"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Edit
                </button>
              )}
              <button
                onClick={() =>
                  setDeleteTarget({
                    kind: detailEntry.kind,
                    id: detailEntry.item.id,
                    title: detailEntry.item.title,
                  })
                }
                className="dn-btn-secondary px-3.5 py-2 text-xs text-rose-500 inline-flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Calendar Entry"
        message={`Are you sure you want to delete "${deleteTarget?.title}"?`}
        onConfirm={handleDeleteConfirmed}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
