import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Plus,
  Search,
  Pin,
  Trash2,
  FileText,
  Tag,
  Check,
  Clock,
  X,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useToast } from '../context/ToastContext';
import { ConfirmModal } from '../components/ConfirmModal';
import { EmptyState } from '../components/EmptyState';
import type { Note } from '../types';

export function NotesPage() {
  const { showToast } = useToast();
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [deleteTarget, setDeleteTarget] = useState<Note | null>(null);

  // Editor state
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('General');
  const [tags, setTags] = useState<string[]>([]);
  const [newTag, setNewTag] = useState('');
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');

  const autosaveTimer = useRef<number | null>(null);
  const loadedNoteIdRef = useRef<string | null>(null);

  const loadNotes = useCallback(async () => {
    try {
      const data = await apiRequest<{ notes: Note[] }>('/api/notes');
      setNotes(data.notes);
      setSelectedId((prev) => {
        if (prev && data.notes.some((n) => n.id === prev)) return prev;
        return data.notes[0]?.id || null;
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load notes', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadNotes();
  }, [loadNotes]);

  const selectedNote = useMemo(
    () => notes.find((n) => n.id === selectedId) || null,
    [notes, selectedId]
  );

  useEffect(() => {
    if (!selectedNote) {
      loadedNoteIdRef.current = null;
      return;
    }
    if (loadedNoteIdRef.current !== selectedNote.id) {
      loadedNoteIdRef.current = selectedNote.id;
      setTitle(selectedNote.title);
      setContent(selectedNote.content);
      setCategory(selectedNote.category);
      setTags(selectedNote.tags || []);
      setSaveState('idle');
    }
  }, [selectedNote]);

  const persistNote = useCallback(
    async (
      id: string,
      payload: { title: string; content: string; category: string; tags: string[] }
    ) => {
      setSaveState('saving');
      try {
        const res = await apiRequest<{ note: Note }>(`/api/notes/${id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setNotes((prev) =>
          prev
            .map((n) => (n.id === id ? res.note : n))
            .sort((a, b) => {
              if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1;
              return b.updated_at.localeCompare(a.updated_at);
            })
        );
        setSaveState('saved');
      } catch {
        setSaveState('idle');
      }
    },
    []
  );

  const scheduleAutosave = (
    id: string,
    next: { title: string; content: string; category: string; tags: string[] }
  ) => {
    if (autosaveTimer.current) window.clearTimeout(autosaveTimer.current);
    setSaveState('saving');
    autosaveTimer.current = window.setTimeout(() => {
      persistNote(id, next);
    }, 600);
  };

  useEffect(() => {
    return () => {
      if (autosaveTimer.current) window.clearTimeout(autosaveTimer.current);
    };
  }, []);

  const handleCreateNote = async () => {
    try {
      const res = await apiRequest<{ note: Note }>('/api/notes', {
        method: 'POST',
        body: JSON.stringify({
          title: 'Untitled Note',
          content: '',
          category: 'General',
          tags: [],
        }),
      });
      setNotes((prev) => [res.note, ...prev]);
      setSelectedId(res.note.id);
      showToast('New note created.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to create note', 'error');
    }
  };

  const handleTogglePin = async (note: Note) => {
    try {
      const res = await apiRequest<{ note: Note }>(`/api/notes/${note.id}`, {
        method: 'PUT',
        body: JSON.stringify({ is_pinned: !note.is_pinned }),
      });
      setNotes((prev) =>
        prev
          .map((n) => (n.id === note.id ? res.note : n))
          .sort((a, b) => {
            if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1;
            return b.updated_at.localeCompare(a.updated_at);
          })
      );
      showToast(res.note.is_pinned ? 'Note pinned to top.' : 'Note unpinned.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update pin', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await apiRequest(`/api/notes/${deleteTarget.id}`, { method: 'DELETE' });
      const remaining = notes.filter((n) => n.id !== deleteTarget.id);
      setNotes(remaining);
      if (selectedId === deleteTarget.id) {
        setSelectedId(remaining[0]?.id || null);
      }
      setDeleteTarget(null);
      showToast('Note deleted.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete note', 'error');
    }
  };

  const addTag = () => {
    const clean = newTag.trim().replace(/^#/, '');
    if (!clean || !selectedNote) return;
    if (tags.includes(clean)) {
      setNewTag('');
      return;
    }
    const nextTags = [...tags, clean];
    setTags(nextTags);
    setNewTag('');
    scheduleAutosave(selectedNote.id, { title, content, category, tags: nextTags });
  };

  const removeTag = (tagToRemove: string) => {
    if (!selectedNote) return;
    const nextTags = tags.filter((t) => t !== tagToRemove);
    setTags(nextTags);
    scheduleAutosave(selectedNote.id, { title, content, category, tags: nextTags });
  };

  const categories = useMemo(() => {
    const set = new Set(notes.map((n) => n.category).filter(Boolean));
    return ['all', ...Array.from(set)];
  }, [notes]);

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notes.filter((n) => {
      if (categoryFilter !== 'all' && n.category !== categoryFilter) return false;
      if (
        q &&
        !n.title.toLowerCase().includes(q) &&
        !n.content.toLowerCase().includes(q) &&
        !n.category.toLowerCase().includes(q) &&
        !n.tags.some((t) => t.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });
  }, [notes, search, categoryFilter]);

  const pinnedNotes = filteredNotes.filter((n) => n.is_pinned);
  const recentNotes = filteredNotes.filter((n) => !n.is_pinned);

  const renderNoteItem = (n: Note) => {
    const active = n.id === selectedId;
    return (
      <button
        key={n.id}
        onClick={() => setSelectedId(n.id)}
        className="w-full text-left p-3 rounded-xl border transition-all"
        style={{
          backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-card)',
          borderColor: active ? 'var(--accent)' : 'var(--border-subtle)',
        }}
      >
        <div className="flex items-start justify-between gap-2">
          <span className="text-sm font-bold truncate">{n.title || 'Untitled Note'}</span>
          {n.is_pinned && <Pin className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />}
        </div>
        <p className="text-xs line-clamp-2 mt-1" style={{ color: 'var(--text-secondary)' }}>
          {n.content || 'Empty note...'}
        </p>
        <div className="flex items-center justify-between gap-2 mt-2 text-[11px]" style={{ color: 'var(--text-muted)' }}>
          <span className="px-2 py-0.5 rounded-full" style={{ backgroundColor: 'var(--bg-muted)' }}>
            {n.category}
          </span>
          <span>{new Date(n.updated_at).toLocaleDateString()}</span>
        </div>
      </button>
    );
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold">Notes</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Distraction-free writing with automatic saving, tags, and pinned notes.
          </p>
        </div>
        <button
          onClick={handleCreateNote}
          className="dn-btn-primary px-4 py-2.5 text-sm inline-flex items-center gap-2 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>New Note</span>
        </button>
      </div>

      {loading ? (
        <div className="dn-card h-96 animate-pulse opacity-60" />
      ) : notes.length === 0 ? (
        <EmptyState
          mascot="bunny"
          icon={<FileText className="w-6 h-6" />}
          title="Your notebook is empty"
          description="Create your first note to capture ideas, study summaries, or daily reflections."
          action={
            <button onClick={handleCreateNote} className="dn-btn-primary px-4 py-2 text-sm">
              Create First Note
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left sidebar list */}
          <div className="lg:col-span-4 space-y-3">
            <div className="dn-card p-3 space-y-2.5">
              <div className="relative">
                <Search
                  className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2"
                  style={{ color: 'var(--text-muted)' }}
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search notes or tags..."
                  className="dn-input w-full pl-9 pr-3 py-2 text-sm"
                />
              </div>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="dn-input w-full px-3 py-2 text-xs font-medium"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c === 'all' ? 'All Categories' : c}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-4 max-h-[65vh] overflow-y-auto pr-1">
              {pinnedNotes.length > 0 && (
                <div className="space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider px-1" style={{ color: 'var(--accent)' }}>
                    Pinned Notes ({pinnedNotes.length})
                  </div>
                  {pinnedNotes.map(renderNoteItem)}
                </div>
              )}

              <div className="space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider px-1" style={{ color: 'var(--text-muted)' }}>
                  Recently Edited ({recentNotes.length})
                </div>
                {recentNotes.length === 0 && pinnedNotes.length === 0 ? (
                  <p className="text-xs p-4 text-center" style={{ color: 'var(--text-muted)' }}>
                    No notes match your search.
                  </p>
                ) : (
                  recentNotes.map(renderNoteItem)
                )}
              </div>
            </div>
          </div>

          {/* Right distraction-free editor */}
          <div className="lg:col-span-8">
            {selectedNote ? (
              <div className="dn-card p-5 sm:p-7 flex flex-col min-h-[65vh]">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                  <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
                    {saveState === 'saving' ? (
                      <span className="inline-flex items-center gap-1 font-medium" style={{ color: 'var(--accent)' }}>
                        <Clock className="w-3.5 h-3.5 animate-spin" />
                        Autosaving...
                      </span>
                    ) : saveState === 'saved' ? (
                      <span className="inline-flex items-center gap-1 text-emerald-500 font-medium">
                        <Check className="w-3.5 h-3.5" />
                        Saved automatically
                      </span>
                    ) : (
                      <span>
                        Last edited {new Date(selectedNote.updated_at).toLocaleString()}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleTogglePin(selectedNote)}
                      className="dn-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1.5"
                      style={
                        selectedNote.is_pinned
                          ? { backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }
                          : undefined
                      }
                    >
                      <Pin className="w-3.5 h-3.5" />
                      <span>{selectedNote.is_pinned ? 'Pinned' : 'Pin Note'}</span>
                    </button>
                    <button
                      onClick={() => setDeleteTarget(selectedNote)}
                      className="dn-btn-secondary px-3 py-1.5 text-xs text-rose-500 inline-flex items-center gap-1.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>

                <input
                  type="text"
                  value={title}
                  onChange={(e) => {
                    const nextTitle = e.target.value;
                    setTitle(nextTitle);
                    scheduleAutosave(selectedNote.id, {
                      title: nextTitle,
                      content,
                      category,
                      tags,
                    });
                  }}
                  placeholder="Note Title"
                  className="bg-transparent border-0 outline-none text-2xl font-extrabold mt-4 mb-3 w-full"
                />

                <div className="flex flex-wrap items-center gap-2 mb-4">
                  <input
                    type="text"
                    value={category}
                    onChange={(e) => {
                      const nextCat = e.target.value;
                      setCategory(nextCat);
                      scheduleAutosave(selectedNote.id, {
                        title,
                        content,
                        category: nextCat,
                        tags,
                      });
                    }}
                    placeholder="Category"
                    className="dn-input px-3 py-1 text-xs font-semibold w-36"
                  />

                  <div className="flex flex-wrap items-center gap-1.5">
                    {tags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium"
                        style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
                      >
                        <Tag className="w-3 h-3" />
                        {tag}
                        <button
                          onClick={() => removeTag(tag)}
                          className="hover:opacity-70"
                          aria-label={`Remove tag ${tag}`}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                    <div className="inline-flex items-center">
                      <input
                        type="text"
                        value={newTag}
                        onChange={(e) => setNewTag(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addTag();
                          }
                        }}
                        placeholder="+ Add tag (Enter)"
                        className="dn-input px-2.5 py-1 text-xs w-32"
                      />
                    </div>
                  </div>
                </div>

                <textarea
                  value={content}
                  onChange={(e) => {
                    const nextContent = e.target.value;
                    setContent(nextContent);
                    scheduleAutosave(selectedNote.id, {
                      title,
                      content: nextContent,
                      category,
                      tags,
                    });
                  }}
                  placeholder="Start writing freely... everything saves automatically."
                  className="flex-1 w-full bg-transparent border-0 outline-none resize-none text-sm sm:text-base leading-relaxed min-h-[320px]"
                />

                <div className="pt-3 border-t text-xs flex justify-between" style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}>
                  <span>
                    {content.trim() ? content.trim().split(/\s+/).length : 0} words · {content.length} characters
                  </span>
                  <span>Autosave enabled</span>
                </div>
              </div>
            ) : (
              <div className="dn-card p-10 text-center" style={{ color: 'var(--text-muted)' }}>
                Select a note from the list or create a new one.
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Note"
        message={`Are you sure you want to delete "${deleteTarget?.title}"?`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
