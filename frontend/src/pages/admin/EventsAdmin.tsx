import { useEffect, useState } from 'react'
import AdminLayout from '../../components/admin/AdminLayout'
import { api } from '../../services/api'
import { Event } from '../../types'

export default function EventsAdmin() {
  const [items, setItems] = useState<Event[]>([])
  const [search, setSearch] = useState('')
  const [form, setForm] = useState({ title: '', description: '', date: '', tags: '' })
  const [creating, setCreating] = useState(false)

  const [editingId, setEditingId] = useState<string | null>(null)
  const [editForm, setEditForm] = useState({ title: '', description: '', date: '' })
  const [savingEdit, setSavingEdit] = useState(false)

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  function load() {
    api.get('/events').then((r) => setItems(r.data)).catch(() => {})
  }
  useEffect(() => {
    load()
  }, [])

  async function create(e: React.FormEvent) {
    e.preventDefault()
    setCreating(true)
    setFeedback(null)
    try {
      const tags = form.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
      await api.post('/events', {
        title: form.title.trim(),
        description: form.description.trim(),
        date: form.date,
        tags,
      })

      setForm({ title: '', description: '', date: '', tags: '' })
      setFeedback({ type: 'success', text: 'Event created successfully.' })
      load()
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.response?.data?.message || 'Failed to create event.' })
    } finally {
      setCreating(false)
    }
  }

  function startEdit(ev: Event) {
    setEditingId(ev._id)
    setEditForm({
      title: ev.title,
      description: ev.description,
      date: ev.date ? new Date(ev.date).toISOString().slice(0, 10) : '',
    })
  }

  async function saveEdit(id: string) {
    setSavingEdit(true)
    setFeedback(null)
    try {
      await api.put(`/events/${id}`, {
        title: editForm.title.trim(),
        description: editForm.description.trim(),
        date: editForm.date,
      })
      setEditingId(null)
      setFeedback({ type: 'success', text: 'Event updated successfully.' })
      load()
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.response?.data?.message || 'Failed to update event.' })
    } finally {
      setSavingEdit(false)
    }
  }

  async function remove(ev: Event) {
    if (!window.confirm(`Delete event "${ev.title}"?`)) return
    setFeedback(null)
    try {
      await api.delete(`/events/${ev._id}`)
      setFeedback({ type: 'success', text: `Event "${ev.title}" deleted.` })
      load()
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.response?.data?.message || 'Failed to delete event.' })
    }
  }

  const q = search.trim().toLowerCase()
  const filtered = items.filter(
    (ev) =>
      !q ||
      ev.title.toLowerCase().includes(q) ||
      ev.description.toLowerCase().includes(q)
  )

  return (
    <AdminLayout
      title="Manage Events"
      subtitle="Create upcoming or past events, edit details, or remove old entries."
    >
      {feedback && (
        <div
          className={`rounded-lg border p-3.5 text-sm ${
            feedback.type === 'success'
              ? 'bg-green-50 border-green-200 text-green-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Create New Event Form */}
      <form className="card p-6 space-y-4" onSubmit={create}>
        <h2 className="text-xl font-bold text-navy font-serif">Create New Event</h2>
        <div className="grid md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Event Title *</label>
            <input
              className="input-field"
              placeholder="e.g., Veterans Welfare Meet 2027"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Event Date *</label>
            <input
              className="input-field"
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              required
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Description *</label>
            <textarea
              className="input-field min-h-[88px]"
              placeholder="Location, timing, and event details..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tags (optional)</label>
            <input
              className="input-field"
              placeholder="e.g., welfare, annual-meet"
              value={form.tags}
              onChange={(e) => setForm({ ...form, tags: e.target.value })}
            />
          </div>
        </div>
        <div className="flex justify-end">
          <button className="btn-primary" disabled={creating}>
            {creating ? 'Creating Event...' : '+ Create Event'}
          </button>
        </div>
      </form>

      {/* Search & Existing Events */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-navy font-serif">All Events ({filtered.length})</h2>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search events..."
          className="input-field max-w-xs"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="card p-6 text-center text-gray-500 text-sm">No events found.</div>
      ) : (
        <div className="space-y-4">
          {filtered.map((ev) => (
            <div key={ev._id} className="card p-5 space-y-3">
              {editingId === ev._id ? (
                <div className="space-y-3">
                  <div className="grid md:grid-cols-3 gap-3">
                    <input
                      className="input-field md:col-span-2"
                      value={editForm.title}
                      onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                      placeholder="Event title"
                    />
                    <input
                      className="input-field"
                      type="date"
                      value={editForm.date}
                      onChange={(e) => setEditForm({ ...editForm, date: e.target.value })}
                    />
                  </div>
                  <textarea
                    className="input-field min-h-[80px]"
                    value={editForm.description}
                    onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={savingEdit}
                      onClick={() => saveEdit(ev._id)}
                      className="px-4 py-2 rounded-lg bg-navy text-white text-sm font-medium hover:bg-navyDark disabled:opacity-50"
                    >
                      {savingEdit ? 'Saving...' : 'Save Changes'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="px-4 py-2 rounded-lg border border-gray-300 text-sm font-medium text-gray-700"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="max-w-3xl">
                    <div className="font-bold text-lg text-navy">{ev.title}</div>
                    <div className="text-xs font-medium text-olive mt-0.5">
                      {new Date(ev.date).toDateString()}
                    </div>
                    <p className="text-sm text-gray-700 mt-2 whitespace-pre-line">{ev.description}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      className="text-navy hover:underline text-sm font-medium"
                      onClick={() => startEdit(ev)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="text-red-600 hover:text-red-700 text-sm font-medium"
                      onClick={() => remove(ev)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </AdminLayout>
  )
}
