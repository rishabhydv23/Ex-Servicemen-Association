import { useEffect, useState } from 'react'
import { api } from '../../services/api'
import { Event } from '../../types'

export default function EventsAdmin() {
  const [items, setItems] = useState<Event[]>([])
  const [form, setForm] = useState({ title: '', description: '', date: '' })
  const [files, setFiles] = useState<FileList | null>(null)

  function load() { api.get('/events').then(r => setItems(r.data)).catch(() => {}) }
  useEffect(() => { load() }, [])

  async function create(e: React.FormEvent) {
    e.preventDefault()
    await api.post('/events', form)
    setForm({ title: '', description: '', date: '' })
    load()
  }

  async function uploadImages(eventId: string) {
    if (!files || files.length === 0) return
    const fd = new FormData()
    Array.from(files).forEach(f => fd.append('images', f))
    await api.post(`/events/${eventId}/images`, fd, { headers: { 'Content-Type': 'multipart/form-data' } })
    setFiles(null)
    load()
  }

  async function remove(id: string) {
    await api.delete(`/events/${id}`)
    load()
  }

  return (
    <div className="bg-gray-50 min-h-screen py-10 px-4">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold text-navy font-serif">Manage Events</h1>
        <form className="card p-6 mt-6 grid gap-4 md:grid-cols-4" onSubmit={create}>
          <input className="input-field" placeholder="Title" value={form.title} onChange={e=>setForm({...form, title:e.target.value})} required />
          <input className="input-field" placeholder="Description" value={form.description} onChange={e=>setForm({...form, description:e.target.value})} required />
          <input className="input-field" type="date" value={form.date} onChange={e=>setForm({...form, date:e.target.value})} required />
          <button className="btn-primary">Add</button>
        </form>

        <div className="mt-6 space-y-4">
          {items.map((e) => (
            <div key={e._id} className="card p-5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-semibold text-navy">{e.title}</div>
                  <div className="text-sm text-gray-600">{new Date(e.date).toDateString()}</div>
                </div>
                <button className="text-red-600 hover:text-red-700 text-sm font-medium" onClick={() => remove(e._id)}>Delete</button>
              </div>
              <div className="mt-3 grid grid-cols-3 md:grid-cols-6 gap-2">
                {e.imageUrls?.map((u, idx) => (
                  <img key={idx} src={u} className="h-20 w-full object-cover rounded-lg" />
                ))}
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <input type="file" multiple onChange={e=>setFiles(e.target.files)} className="text-sm text-gray-600" />
                <button className="btn-accent py-2 px-4 text-sm" onClick={() => uploadImages(e._id)}>Upload Images</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}