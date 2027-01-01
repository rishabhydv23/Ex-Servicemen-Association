import { useEffect, useState } from 'react'
import AdminLayout from '../../components/admin/AdminLayout'
import { api } from '../../services/api'
import { Member, RegisteredUser } from '../../types'

type RegistrationFilter = 'pending' | 'active' | 'rejected' | 'all'

export default function MembersAdmin() {
  const [items, setItems] = useState<Member[]>([])
  const [registrations, setRegistrations] = useState<RegisteredUser[]>([])
  const [filter, setFilter] = useState<RegistrationFilter>('pending')
  const [search, setSearch] = useState('')
  const [actionId, setActionId] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const [showAddForm, setShowAddForm] = useState(false)
  const [form, setForm] = useState({ name: '', role: '', bio: '', mobile: '', priority: 0 })
  const [creating, setCreating] = useState(false)

  const [editingId, setEditingId] = useState<string | null>(null)
  const [editForm, setEditForm] = useState({ name: '', role: '', bio: '', mobile: '', priority: 0 })
  const [savingEdit, setSavingEdit] = useState(false)

  function loadMembers() {
    api.get('/members').then((r) => setItems(r.data)).catch(() => {})
  }

  function loadRegistrations() {
    api
      .get('/members/registrations')
      .then((r) => setRegistrations(r.data))
      .catch(() => {})
  }

  function load() {
    loadMembers()
    loadRegistrations()
  }

  useEffect(() => {
    load()
  }, [])

  async function create(e: React.FormEvent) {
    e.preventDefault()
    setCreating(true)
    setFeedback(null)
    try {
      await api.post('/members', {
        name: form.name.trim(),
        role: form.role.trim(),
        bio: form.bio.trim(),
        mobile: form.mobile.trim(),
        priority: Number(form.priority) || 0,
      })
      setForm({ name: '', role: '', bio: '', mobile: '', priority: 0 })
      setShowAddForm(false)
      setFeedback({ type: 'success', text: 'Additional member added successfully.' })
      loadMembers()
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.response?.data?.message || 'Failed to add member.' })
    } finally {
      setCreating(false)
    }
  }

  function startEdit(m: Member) {
    setEditingId(m._id)
    setEditForm({
      name: m.name || '',
      role: m.role || '',
      bio: m.bio || '',
      mobile: m.mobile || '',
      priority: m.priority || 0,
    })
  }

  async function saveEdit(id: string) {
    setSavingEdit(true)
    setFeedback(null)
    try {
      await api.put(`/members/${id}`, {
        name: editForm.name.trim(),
        role: editForm.role.trim(),
        bio: editForm.bio.trim(),
        mobile: editForm.mobile.trim(),
        priority: Number(editForm.priority) || 0,
      })
      setEditingId(null)
      setFeedback({ type: 'success', text: 'Member details updated.' })
      loadMembers()
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.response?.data?.message || 'Failed to update member.' })
    } finally {
      setSavingEdit(false)
    }
  }

  async function remove(m: Member) {
    if (!window.confirm(`Remove ${m.name} from Additional Members?`)) return
    setFeedback(null)
    try {
      await api.delete(`/members/${m._id}`)
      setFeedback({ type: 'success', text: `${m.name} removed from Additional Members.` })
      load()
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.response?.data?.message || 'Failed to delete member.' })
    }
  }

  async function approveRegistration(u: RegisteredUser) {
    setActionId(u._id)
    setFeedback(null)
    try {
      await api.post(`/members/registrations/${u._id}/approve`)
      setFeedback({
        type: 'success',
        text: `${u.name} approved and added to Additional Members.`,
      })
      load()
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.response?.data?.message || 'Failed to approve registration.' })
    } finally {
      setActionId(null)
    }
  }

  async function rejectRegistration(u: RegisteredUser) {
    if (!window.confirm(`Reject registration for ${u.name}?`)) return
    setActionId(u._id)
    setFeedback(null)
    try {
      await api.post(`/members/registrations/${u._id}/reject`)
      setFeedback({ type: 'success', text: `${u.name}'s registration has been rejected.` })
      load()
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.response?.data?.message || 'Failed to reject registration.' })
    } finally {
      setActionId(null)
    }
  }

  const pendingCount = registrations.filter((r) => r.membershipStatus === 'pending').length
  const q = search.trim().toLowerCase()

  const filteredRegistrations = registrations.filter((r) => {
    const matchesStatus = filter === 'all' || r.membershipStatus === filter
    if (!matchesStatus) return false
    if (!q) return true
    return [
      r.name,
      r.email,
      r.phone,
      r.address,
      r.serviceDetails?.branch,
      r.serviceDetails?.rank,
      r.serviceDetails?.serviceNumber,
    ]
      .filter(Boolean)
      .some((val) => String(val).toLowerCase().includes(q))
  })

  const filteredMembers = items.filter((m) => {
    if (!q) return true
    return [m.name, m.role, m.bio, m.mobile]
      .filter(Boolean)
      .some((val) => String(val).toLowerCase().includes(q))
  })

  return (
    <AdminLayout
      title="Members & Verification"
      subtitle="Verify newly registered ex-servicemen before adding them to Additional Members, or manage existing members."
      pendingCountOverride={pendingCount}
      actions={
        <button
          type="button"
          onClick={() => setShowAddForm((prev) => !prev)}
          className="btn-primary text-sm"
        >
          {showAddForm ? 'Close Form' : '+ Add Member Manually'}
        </button>
      }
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

      {/* Search bar & status tabs */}
      <div className="card p-4 flex flex-wrap items-center justify-between gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, email, phone, rank, branch, or address..."
          className="input-field max-w-md"
        />
        <div className="flex flex-wrap gap-2">
          {([
            { key: 'pending', label: `Pending (${pendingCount})` },
            { key: 'active', label: 'Approved' },
            { key: 'rejected', label: 'Rejected' },
            { key: 'all', label: 'All Registrations' },
          ] as const).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                filter === tab.key
                  ? 'bg-navy text-white'
                  : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Add Member Manually Form */}
      {showAddForm && (
        <form className="card p-6 space-y-4 border-navy/20" onSubmit={create}>
          <h2 className="text-xl font-bold text-navy font-serif">Add Additional Member Manually</h2>
          <div className="grid md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
              <input
                className="input-field"
                placeholder="e.g., Subedar Rajesh Kumar"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Rank / Role *</label>
              <input
                className="input-field"
                placeholder="e.g., Army Veteran / Member"
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Mobile Number</label>
              <input
                className="input-field"
                placeholder="Optional phone number"
                value={form.mobile}
                onChange={(e) => setForm({ ...form, mobile: e.target.value })}
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Bio / Address</label>
              <input
                className="input-field"
                placeholder="City, district, or brief details"
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Display Priority</label>
              <input
                className="input-field"
                type="number"
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: Number(e.target.value) })}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-100"
            >
              Cancel
            </button>
            <button className="btn-primary text-sm" disabled={creating}>
              {creating ? 'Adding...' : 'Add Member'}
            </button>
          </div>
        </form>
      )}

      {/* Member Verification & Approvals */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-navy font-serif">
          Member Registrations ({filteredRegistrations.length})
        </h2>

        {filteredRegistrations.length === 0 ? (
          <div className="card p-6 text-center text-gray-500 text-sm">
            No {filter === 'all' ? '' : filter} registrations match your filter.
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {filteredRegistrations.map((u) => (
              <div key={u._id} className="card p-5 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-lg text-navy">{u.name}</h3>
                      <div className="text-sm text-gray-600">
                        {u.email}{' '}
                        {u.emailVerified && (
                          <span className="inline-block ml-1 px-2 py-0.5 text-xs bg-green-100 text-green-800 rounded-full">
                            Email Verified
                          </span>
                        )}
                      </div>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${
                        u.membershipStatus === 'active'
                          ? 'bg-green-100 text-green-800'
                          : u.membershipStatus === 'rejected'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {u.membershipStatus === 'active' ? 'Approved' : u.membershipStatus}
                    </span>
                  </div>

                  <div className="mt-3 text-sm text-gray-700 space-y-1">
                    {u.phone && <div><span className="font-medium">Phone:</span> {u.phone}</div>}
                    {u.address && <div><span className="font-medium">Address:</span> {u.address}</div>}
                    {u.serviceDetails?.branch && (
                      <div><span className="font-medium">Branch:</span> {u.serviceDetails.branch}</div>
                    )}
                    {u.serviceDetails?.rank && (
                      <div><span className="font-medium">Rank:</span> {u.serviceDetails.rank}</div>
                    )}
                    {u.serviceDetails?.serviceNumber && (
                      <div><span className="font-medium">Service No:</span> {u.serviceDetails.serviceNumber}</div>
                    )}
                    {(u.serviceDetails?.fromDate || u.serviceDetails?.toDate) && (
                      <div>
                        <span className="font-medium">Service Period:</span>{' '}
                        {u.serviceDetails.fromDate ? new Date(u.serviceDetails.fromDate).toLocaleDateString() : '—'}
                        {' – '}
                        {u.serviceDetails.toDate ? new Date(u.serviceDetails.toDate).toLocaleDateString() : '—'}
                      </div>
                    )}
                    <div className="text-xs text-gray-500 pt-1">
                      Registered: {new Date(u.createdAt).toLocaleString()}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-2 border-t border-gray-100">
                  {u.membershipStatus !== 'active' && (
                    <button
                      type="button"
                      disabled={actionId === u._id}
                      onClick={() => approveRegistration(u)}
                      className="px-4 py-2 rounded-lg bg-green-600 text-white text-sm font-medium hover:bg-green-700 disabled:opacity-50 transition"
                    >
                      {actionId === u._id ? 'Processing...' : 'Approve & Add Member'}
                    </button>
                  )}
                  {u.membershipStatus !== 'rejected' && (
                    <button
                      type="button"
                      disabled={actionId === u._id}
                      onClick={() => rejectRegistration(u)}
                      className="px-4 py-2 rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-700 disabled:opacity-50 transition"
                    >
                      Reject
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Published Additional Members */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-navy font-serif">
          Published Additional Members ({filteredMembers.length})
        </h2>

        {filteredMembers.length === 0 ? (
          <div className="card p-6 text-center text-gray-500 text-sm">
            No additional members found.
          </div>
        ) : (
          <div className="grid md:grid-cols-3 gap-4">
            {filteredMembers.map((m) => (
              <div key={m._id} className="card p-4 flex flex-col justify-between">
                {editingId === m._id ? (
                  <div className="space-y-2.5">
                    <input
                      className="input-field text-sm"
                      placeholder="Name"
                      value={editForm.name}
                      onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                    />
                    <input
                      className="input-field text-sm"
                      placeholder="Role / Rank"
                      value={editForm.role}
                      onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}
                    />
                    <input
                      className="input-field text-sm"
                      placeholder="Mobile"
                      value={editForm.mobile}
                      onChange={(e) => setEditForm({ ...editForm, mobile: e.target.value })}
                    />
                    <input
                      className="input-field text-sm"
                      placeholder="Bio / Address"
                      value={editForm.bio}
                      onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                    />
                    <input
                      className="input-field text-sm"
                      type="number"
                      placeholder="Priority"
                      value={editForm.priority}
                      onChange={(e) => setEditForm({ ...editForm, priority: Number(e.target.value) })}
                    />
                    <div className="flex gap-2 pt-2">
                      <button
                        type="button"
                        disabled={savingEdit}
                        onClick={() => saveEdit(m._id)}
                        className="px-3 py-1.5 rounded-lg bg-navy text-white text-xs font-medium hover:bg-navyDark disabled:opacity-50"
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
                      <div className="font-semibold text-navy">{m.name}</div>
                      <div className="text-sm text-gray-600">{m.role}</div>
                      {m.mobile && <div className="text-sm text-gray-600 mt-0.5">Mobile: {m.mobile}</div>}
                      {m.bio && <p className="text-sm text-gray-700 mt-1">{m.bio}</p>}
                    </div>
                    <div className="flex items-center gap-4 mt-4 pt-3 border-t border-gray-100">
                      <button
                        type="button"
                        className="text-navy hover:underline text-sm font-medium"
                        onClick={() => startEdit(m)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="text-red-600 hover:text-red-700 text-sm font-medium"
                        onClick={() => remove(m)}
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
      </section>
    </AdminLayout>
  )
}
