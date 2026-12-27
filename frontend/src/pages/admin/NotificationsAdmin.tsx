import { useEffect, useState } from 'react'
import { api } from '../../services/api'
import { Notification } from '../../types'

export default function NotificationsAdmin() {
  const [items, setItems] = useState<Notification[]>([])
  const [form, setForm] = useState({ title: '', message: '' })

  function load() {
    api.get('/notifications').then((r: any) => setItems(r.data)).catch(() => {})
  }
  useEffect(() => { load() }, [])

  async function create(e: React.FormEvent) {
    e.preventDefault()
    await api.post('/notifications', form)
    setForm({ title: '', message: '' })
    load()
  }

  async function remove(id: string) {
    await api.delete(`/notifications/${id}`)
    load()
  }

  return (
    <div className="bg-gray-50 min-h-screen py-10 px-4">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold text-navy font-serif">Manage Notifications</h1>
        <form className="card p-6 mt-6 grid gap-4 md:grid-cols-3" onSubmit={create}>
          <input className="input-field" placeholder="Title" value={form.title} onChange={e=>setForm({...form, title:e.target.value})} required />
          <input className="input-field" placeholder="Message" value={form.message} onChange={e=>setForm({...form, message:e.target.value})} required />
          <button className="btn-primary">Add</button>
        </form>
        <div className="mt-6 grid md:grid-cols-2 gap-4">
          {items.map((n) => (
            <div key={n._id} className="card p-4 flex items-start justify-between gap-4">
              <div>
                <div className="font-semibold text-navy">{n.title}</div>
                <div className="text-sm text-gray-700 mt-1">{n.message}</div>
              </div>
              <button className="text-red-600 hover:text-red-700 text-sm font-medium shrink-0" onClick={() => remove(n._id)}>Delete</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}