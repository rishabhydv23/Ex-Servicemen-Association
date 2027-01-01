import { useEffect, useState } from 'react'
import { api } from '../../services/api'
import { Member, RegisteredUser } from '../../types'

type RegistrationFilter = 'pending' | 'active' | 'rejected' | 'all'

export default function MembersAdmin(){
  const [items, setItems] = useState<Member[]>([])
  const [registrations, setRegistrations] = useState<RegisteredUser[]>([])
  const [filter, setFilter] = useState<RegistrationFilter>('pending')
  const [actionId, setActionId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string>('')
  const [form, setForm] = useState({ name: '', role: '', bio: '', mobile: '', priority: 0 })
  const [file, setFile] = useState<File | null>(null)

  function loadMembers(){
    api.get('/members').then(r => setItems(r.data)).catch(() => {})
  }

  function loadRegistrations(){
    api.get('/members/registrations')
      .then(r => setRegistrations(r.data))
      .catch(() => {})
  }

  function load(){
    loadMembers()
    loadRegistrations()
  }

  useEffect(() => { load() }, [])

  async function create(e: React.FormEvent){
    e.preventDefault()
    const fd = new FormData()
    fd.append('name', form.name)
    fd.append('role', form.role)
    fd.append('bio', form.bio)
    fd.append('mobile', form.mobile)
    fd.append('priority', String(form.priority))
    if (file) fd.append('photo', file)
    await api.post('/members', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
    setForm({ name: '', role: '', bio: '', mobile: '', priority: 0 }); setFile(null); loadMembers()
  }

  async function remove(id: string){
    await api.delete(`/members/${id}`)
    load()
  }

  async function approveRegistration(userId: string){
    setActionId(userId)
    setActionError('')
    try {
      await api.post(`/members/registrations/${userId}/approve`)
      load()
    } catch (err: any) {
      setActionError(err?.response?.data?.message || 'Failed to approve registration')
    } finally {
      setActionId(null)
    }
  }

  async function rejectRegistration(userId: string){
    setActionId(userId)
    setActionError('')
    try {
      await api.post(`/members/registrations/${userId}/reject`)
      load()
    } catch (err: any) {
      setActionError(err?.response?.data?.message || 'Failed to reject registration')
    } finally {
      setActionId(null)
    }
  }

  const pendingCount = registrations.filter(r => r.membershipStatus === 'pending').length
  const filteredRegistrations = filter === 'all'
    ? registrations
    : registrations.filter(r => r.membershipStatus === filter)

  return (
    <div className="bg-gray-50 min-h-screen py-10 px-4">
      <div className="max-w-6xl mx-auto space-y-10">
        {/* Pending Registrations Verification & Approval */}
        <section>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-navy font-serif">Member Verification &amp; Approvals</h1>
              <p className="text-sm text-gray-600 mt-1">
                Registered users remain pending until approved by an admin. Approved users are automatically added to Additional Members.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {([
                { key: 'pending', label: `Pending (${pendingCount})` },
                { key: 'active', label: 'Approved' },
                { key: 'rejected', label: 'Rejected' },
                { key: 'all', label: 'All' },
              ] as const).map(tab => (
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

          {actionError && (
            <div className="mt-4 bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 text-sm">
              {actionError}
            </div>
          )}

          {filteredRegistrations.length === 0 ? (
            <div className="card p-6 mt-4 text-center text-gray-500 text-sm">
              No {filter === 'all' ? '' : filter} registrations found.
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-4 mt-4">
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
                        onClick={() => approveRegistration(u._id)}
                        className="px-4 py-2 rounded-lg bg-green-600 text-white text-sm font-medium hover:bg-green-700 disabled:opacity-50 transition"
                      >
                        {actionId === u._id ? 'Processing...' : 'Approve & Add Member'}
                      </button>
                    )}
                    {u.membershipStatus !== 'rejected' && (
                      <button
                        type="button"
                        disabled={actionId === u._id}
                        onClick={() => rejectRegistration(u._id)}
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

        {/* Manage Additional Members */}
        <section>
          <h2 className="text-2xl font-bold text-navy font-serif">Manage Additional Members</h2>
          <form className="card p-6 mt-4 grid md:grid-cols-6 gap-3 items-center" onSubmit={create}>
            <input className="input-field" placeholder="Name" value={form.name} onChange={e=>setForm({...form, name:e.target.value})} required />
            <input className="input-field" placeholder="Role" value={form.role} onChange={e=>setForm({...form, role:e.target.value})} required />
            <input className="input-field" placeholder="Bio" value={form.bio} onChange={e=>setForm({...form, bio:e.target.value})} />
            <input className="input-field" placeholder="Mobile" value={form.mobile} onChange={e=>setForm({...form, mobile:e.target.value})} />
            <input className="input-field" type="number" placeholder="Priority" value={form.priority} onChange={e=>setForm({...form, priority:Number(e.target.value)})} />
            <div className="flex items-center gap-2"><input type="file" onChange={e=>setFile(e.target.files?.[0]||null)} className="text-xs text-gray-600 w-full" /><button className="btn-primary shrink-0">Add</button></div>
          </form>
          <div className="grid md:grid-cols-3 gap-4 mt-6">
            {items.map((m) => (
              <div key={m._id} className="card p-4">
                {m.photoUrl && <img src={m.photoUrl} className="h-40 w-full object-cover rounded-lg" />}
                <div className="font-semibold text-navy mt-3">{m.name}</div>
                <div className="text-sm text-gray-600">{m.role}</div>
                {m.mobile && <div className="text-sm text-gray-600">Mobile: {m.mobile}</div>}
                <p className="text-sm text-gray-700 mt-1">{m.bio}</p>
                <button className="text-red-600 hover:text-red-700 text-sm font-medium mt-3" onClick={() => remove(m._id)}>Delete</button>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
