import { useEffect, useState } from 'react'
import { api } from '../../services/api'
import { Member } from '../../types'

export default function MembersAdmin(){
  const [items, setItems] = useState<Member[]>([])
  const [form, setForm] = useState({ name: '', role: '', bio: '', mobile: '', priority: 0 })
  const [file, setFile] = useState<File | null>(null)

  function load(){ api.get('/members').then(r => setItems(r.data)).catch(() => {}) }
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
    setForm({ name: '', role: '', bio: '', mobile: '', priority: 0 }); setFile(null); load()
  }

  async function remove(id: string){ await api.delete(`/members/${id}`); load() }

  return (
    <div className="bg-gray-50 min-h-screen py-10 px-4">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold text-navy font-serif">Manage Head Members</h1>
        <form className="card p-6 mt-6 grid md:grid-cols-6 gap-3 items-center" onSubmit={create}>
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
      </div>
    </div>
  )
}