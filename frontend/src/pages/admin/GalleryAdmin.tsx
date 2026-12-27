import { useEffect, useState } from 'react'
import { api } from '../../services/api'
import { Photo } from '../../types'

export default function GalleryAdmin() {
  const [items, setItems] = useState<Photo[]>([])
  const [title, setTitle] = useState('')
  const [tags, setTags] = useState('')
  const [file, setFile] = useState<File | null>(null)

  function load(){ api.get('/gallery').then(r => setItems(r.data)).catch(() => {}) }
  useEffect(() => { load() }, [])

  async function upload(e: React.FormEvent){
    e.preventDefault()
    if (!file) return
    const fd = new FormData()
    fd.append('images', file)
    fd.append('title', title)
    fd.append('tags', tags)
    await api.post('/gallery', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
    setFile(null); setTitle(''); setTags(''); load()
  }

  async function remove(id: string){ await api.delete(`/gallery/${id}`); load() }

  return (
    <div className="bg-gray-50 min-h-screen py-10 px-4">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold text-navy font-serif">Manage Gallery</h1>
        <form className="card p-6 mt-6 flex flex-col md:flex-row gap-4 items-center" onSubmit={upload}>
          <input className="input-field" placeholder="Title" value={title} onChange={e=>setTitle(e.target.value)} />
          <input className="input-field" placeholder="Tags (comma separated)" value={tags} onChange={e=>setTags(e.target.value)} />
          <input type="file" onChange={e=>setFile(e.target.files?.[0] || null)} className="text-sm text-gray-600 w-full md:w-auto" />
          <button className="btn-primary shrink-0">Upload</button>
        </form>
        <div className="grid md:grid-cols-4 gap-4 mt-6">
          {items.map((p) => (
            <div key={p._id} className="card p-3">
              <img src={p.url} className="h-40 w-full object-cover rounded-lg" onLoad={() => console.log('Admin thumbnail loaded:', p.url)} onError={(e) => {
                console.error('Admin thumbnail failed to load:', p.url);
                e.currentTarget.src = '/placeholder-admin.png'; // Fallback thumbnail
              }} />
              <div className="flex items-center justify-between mt-3">
                <div className="text-xs text-gray-600">{(p.tags||[]).join(', ')}</div>
                <button className="text-red-600 hover:text-red-700 text-sm font-medium" onClick={() => remove(p._id)}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}