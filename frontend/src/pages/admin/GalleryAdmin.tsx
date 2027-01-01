import { useEffect, useState } from 'react'
import AdminLayout from '../../components/admin/AdminLayout'
import { api } from '../../services/api'
import { Photo } from '../../types'

export default function GalleryAdmin() {
  const [items, setItems] = useState<Photo[]>([])
  const [search, setSearch] = useState('')
  const [title, setTitle] = useState('')
  const [tags, setTags] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string>('')
  const [uploading, setUploading] = useState(false)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  function load() {
    api.get('/gallery').then((r) => setItems(r.data)).catch(() => {})
  }
  useEffect(() => {
    load()
  }, [])

  function handleFileChange(selected: File | null) {
    setFile(selected)
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setPreviewUrl(selected ? URL.createObjectURL(selected) : '')
  }

  async function upload(e: React.FormEvent) {
    e.preventDefault()
    if (!file) {
      setFeedback({ type: 'error', text: 'Please select an image file to upload.' })
      return
    }
    setUploading(true)
    setFeedback(null)
    try {
      const fd = new FormData()
      fd.append('images', file)
      fd.append('title', title.trim())
      fd.append('tags', tags)
      await api.post('/gallery', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      handleFileChange(null)
      setTitle('')
      setTags('')
      setFeedback({ type: 'success', text: 'Photo uploaded to gallery.' })
      load()
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.response?.data?.message || 'Failed to upload photo.' })
    } finally {
      setUploading(false)
    }
  }

  async function remove(p: Photo) {
    if (!window.confirm(`Delete photo${p.title ? ` "${p.title}"` : ''}?`)) return
    setFeedback(null)
    try {
      await api.delete(`/gallery/${p._id}`)
      setFeedback({ type: 'success', text: 'Photo deleted.' })
      load()
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.response?.data?.message || 'Failed to delete photo.' })
    }
  }

  const q = search.trim().toLowerCase()
  const filtered = items.filter(
    (p) =>
      !q ||
      (p.title && p.title.toLowerCase().includes(q)) ||
      (p.tags || []).some((t) => t.toLowerCase().includes(q))
  )

  return (
    <AdminLayout
      title="Manage Gallery"
      subtitle="Upload photos with captions and tags for the public gallery."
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

      <form className="card p-6 space-y-4" onSubmit={upload}>
        <h2 className="text-xl font-bold text-navy font-serif">Upload New Photo</h2>
        <div className="grid md:grid-cols-3 gap-4 items-start">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Title / Caption</label>
            <input
              className="input-field"
              placeholder="e.g., Independence Day Celebration"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tags (comma-separated)</label>
            <input
              className="input-field"
              placeholder="e.g., ceremony, veterans"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Select Image *</label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => handleFileChange(e.target.files?.[0] || null)}
              className="text-sm text-gray-600 w-full"
            />
          </div>
        </div>

        {previewUrl && (
          <div className="pt-2">
            <p className="text-xs font-medium text-gray-600 mb-1">Preview:</p>
            <img src={previewUrl} alt="Preview" className="h-36 rounded-lg object-cover border border-gray-200" />
          </div>
        )}

        <div className="flex justify-end">
          <button className="btn-primary" disabled={uploading}>
            {uploading ? 'Uploading...' : '+ Upload Photo'}
          </button>
        </div>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-navy font-serif">Gallery Photos ({filtered.length})</h2>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter by title or tag..."
          className="input-field max-w-xs"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="card p-6 text-center text-gray-500 text-sm">No gallery photos found.</div>
      ) : (
        <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-4">
          {filtered.map((p) => (
            <div key={p._id} className="card p-3 flex flex-col justify-between">
              <div>
                <img
                  src={p.url}
                  alt={p.title || 'Gallery photo'}
                  className="h-40 w-full object-cover rounded-lg"
                  onError={(e) => {
                    e.currentTarget.src = '/placeholder-admin.png'
                  }}
                />
                {p.title && <div className="font-medium text-sm text-navy mt-2">{p.title}</div>}
                {p.tags && p.tags.length > 0 && (
                  <div className="text-xs text-gray-500 mt-1">{p.tags.filter(Boolean).join(', ')}</div>
                )}
              </div>
              <button
                type="button"
                className="text-red-600 hover:text-red-700 text-sm font-medium mt-3 text-left"
                onClick={() => remove(p)}
              >
                Delete
              </button>
            </div>
          ))}
        </div>
      )}
    </AdminLayout>
  )
}
