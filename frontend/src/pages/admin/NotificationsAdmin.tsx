import { useEffect, useState } from 'react'
import AdminLayout from '../../components/admin/AdminLayout'
import { api } from '../../services/api'
import { Notification } from '../../types'

export default function NotificationsAdmin() {
  const [items, setItems] = useState<Notification[]>([])
  const [search, setSearch] = useState('')
  const [form, setForm] = useState({ title: '', message: '', date: '' })
  const [creating, setCreating] = useState(false)

  const [editingId, setEditingId] = useState<string | null>(null)
  const [editForm, setEditForm] = useState({ title: '', message: '' })
  const [savingEdit, setSavingEdit] = useState(false)

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  function load() {
    api.get('/notifications').then((r) => setItems(r.data)).catch(() => {})
  }
  useEffect(() => {
    load()
  }, [])

  async function create(e: React.FormEvent) {
    e.preventDefault()
    setCreating(true)
    setFeedback(null)
    try {
      await api.post('/notifications', {
        title: form.title.trim(),
        message: form.message.trim(),
        ...(form.date ? { date: form.date } : {}),
      })
      setForm({ title: '', message: '', date: '' })
      setFeedback({ type: 'success', text: 'Notification published.' })
      load()
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.response?.data?.message || 'Failed to publish notification.' })
    } finally {
      setCreating(false)
    }
  }

  function startEdit(n: Notification) {
    setEditingId(n._id)
    setEditForm({ title: n.title, message: n.message })
  }

  async function saveEdit(id: string) {
    setSavingEdit(true)
    setFeedback(null)
    try {
      await api.put(`/notifications/${id}`, {
        title: editForm.title.trim(),
        message: editForm.message.trim(),
      })
      setEditingId(null)
      setFeedback({ type: 'success', text: 'Notification updated.' })
      load()
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.response?.data?.message || 'Failed to update notification.' })
    } finally {
      setSavingEdit(false)
    }
  }

  async function remove(n: Notification) {
    if (!window.confirm(`Delete notification "${n.title}"?`)) return
    setFeedback(null)
    try {
      await api.delete(`/notifications/${n._id}`)
      setFeedback({ type: 'success', text: 'Notification deleted.' })
      load()
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.response?.data?.message || 'Failed to delete notification.' })
    }
  }

  const q = search.trim().toLowerCase()
  const filtered = items.filter(
    (n) => !q || n.title.toLowerCase().includes(q) || n.message.toLowerCase().includes(q)
  )

  return (
    <AdminLayout
      title="Manage Notifications"
      subtitle="Post important announcements, circulars, and updates for veterans and visitors."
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

      <form className="card p-6 space-y-4" onSubmit={create}>
        <h2 className="text-xl font-bold text-navy font-serif">Post New Notification</h2>
        <div className="grid md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
            <input
              className="input-field"
              placeholder="e.g., Pension Camp Notice"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Date (optional)</label>
            <input
              className="input-field"
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
            />
          </div>
          <div className="md:col-span-3">
            <label className="block text-sm font-medium text-gray-700 mb-1">Message *</label>
            <textarea
              className="input-field min-h-[90px]"
              placeholder="Write the full notification details..."
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              required
            />
          </div>
        </div>
        <div className="flex justify-end">
          <button className="btn-primary" disabled={creating}>
            {creating ? 'Publishing...' : '+ Publish Notification'}
          </button>
        </div>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-navy font-serif">
          Published Notifications ({filtered.length})
        </h2>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search notifications..."
          className="input-field max-w-xs"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="card p-6 text-center text-gray-500 text-sm">No notifications found.</div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {filtered.map((n) => (
            <div key={n._id} className="card p-5 flex flex-col justify-between gap-3">
              {editingId === n._id ? (
                <div className="space-y-3">
                  <input
                    className="input-field"
                    value={editForm.title}
                    onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                  />
                  <textarea
                    className="input-field min-h-[80px]"
                    value={editForm.message}
                    onChange={(e) => setEditForm({ ...editForm, message: e.target.value })}
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={savingEdit}
                      onClick={() => saveEdit(n._id)}
                      className="px-3 py-1.5 rounded-lg bg-navy text-white text-xs font-medium disabled:opacity-50"
                    >
                      {savingEdit ? 'Saving...' : 'Save'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="px-3 py-1.5 rounded-lg border border-gray-300 text-xs font-medium text-gray-700"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div>
                    <div className="font-semibold text-navy text-lg">{n.title}</div>
                    <div className="text-xs text-gray-500 mt-0.5">
                      {new Date(n.date || n.createdAt).toLocaleDateString()}
                    </div>
                    <div className="text-sm text-gray-700 mt-2 whitespace-pre-line">{n.message}</div>
                  </div>
                  <div className="flex items-center gap-4 pt-2 border-t border-gray-100">
                    <button
                      type="button"
                      className="text-navy hover:underline text-sm font-medium"
                      onClick={() => startEdit(n)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="text-red-600 hover:text-red-700 text-sm font-medium"
                      onClick={() => remove(n)}
                    >
                      Delete
                    </button>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </AdminLayout>
  )
}
