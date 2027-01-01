import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import AdminLayout from '../../components/admin/AdminLayout'
import { api } from '../../services/api'
import { RegisteredUser } from '../../types'

export default function Dashboard() {
  const [stats, setStats] = useState({
    notifications: 0,
    events: 0,
    members: 0,
  })
  const [pendingUsers, setPendingUsers] = useState<RegisteredUser[]>([])
  const [loading, setLoading] = useState(true)
  const [actionId, setActionId] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  async function loadDashboard() {
    try {
      const [n, e, m, p] = await Promise.all([
        api.get('/notifications'),
        api.get('/events'),
        api.get('/members'),
        api.get('/members/registrations?status=pending').catch(() => ({ data: [] })),
      ])
      setStats({
        notifications: n.data.length,
        events: e.data.length,
        members: m.data.length,
      })
      setPendingUsers(Array.isArray(p.data) ? p.data : [])
    } catch {
      setFeedback({ type: 'error', text: 'Could not load dashboard summary. Please refresh.' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDashboard()
  }, [])

  async function handleDecision(user: RegisteredUser, decision: 'approve' | 'reject') {
    if (decision === 'reject' && !window.confirm(`Reject registration for ${user.name}?`)) {
      return
    }
    setActionId(user._id)
    setFeedback(null)
    try {
      await api.post(`/members/registrations/${user._id}/${decision}`)
      setFeedback({
        type: 'success',
        text:
          decision === 'approve'
            ? `${user.name} has been approved and added to Additional Members.`
            : `${user.name}'s registration has been rejected.`,
      })
      await loadDashboard()
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err?.response?.data?.message || `Failed to ${decision} registration.`,
      })
    } finally {
      setActionId(null)
    }
  }

  return (
    <AdminLayout
      title="Admin Dashboard"
      subtitle="Manage member verifications, events, and notifications from one place."
      pendingCountOverride={pendingUsers.length}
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

      {/* Summary Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Pending Approvals"
          value={pendingUsers.length}
          to="/admin/members"
          highlight={pendingUsers.length > 0}
          hint="Needs verification"
        />
        <StatCard title="Additional Members" value={stats.members} to="/admin/members" hint="Published on About page" />
        <StatCard title="Events" value={stats.events} to="/admin/events" hint="Manage foundation events" />
        <StatCard title="Notifications" value={stats.notifications} to="/admin/notifications" hint="Public announcements" />
      </div>

      {/* Quick Actions */}
      <section className="card p-5">
        <h2 className="text-lg font-bold text-navy font-serif mb-3">Quick Actions</h2>
        <div className="grid sm:grid-cols-3 gap-3">
          <Link
            to="/admin/members"
            className="flex items-center justify-between px-4 py-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 font-medium text-sm hover:bg-amber-100 transition"
          >
            <span>Verify Pending Members</span>
            <span className="font-bold">{pendingUsers.length} →</span>
          </Link>
          <Link
            to="/admin/events"
            className="flex items-center justify-between px-4 py-3 rounded-lg bg-blue-50 border border-blue-200 text-navy font-medium text-sm hover:bg-blue-100 transition"
          >
            <span>+ Add New Event</span>
            <span>→</span>
          </Link>
          <Link
            to="/admin/notifications"
            className="flex items-center justify-between px-4 py-3 rounded-lg bg-green-50 border border-green-200 text-green-900 font-medium text-sm hover:bg-green-100 transition"
          >
            <span>+ Post Notification</span>
            <span>→</span>
          </Link>
        </div>
      </section>

      {/* Inline Pending Approvals */}
      <section className="card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-xl font-bold text-navy font-serif">
              Pending Member Verifications
            </h2>
            <p className="text-sm text-gray-600">
              Review new registrations directly here or open Members &amp; Approvals for full history.
            </p>
          </div>
          <Link to="/admin/members" className="text-sm font-medium text-navy hover:underline">
            Open Full Member Manager →
          </Link>
        </div>

        {loading ? (
          <p className="text-sm text-gray-500 py-4">Loading pending registrations...</p>
        ) : pendingUsers.length === 0 ? (
          <div className="bg-gray-50 border border-dashed border-gray-200 rounded-lg p-6 text-center text-sm text-gray-500">
            All caught up! No pending member registrations waiting for approval.
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {pendingUsers.slice(0, 6).map((u) => (
              <div key={u._id} className="border border-gray-200 rounded-lg p-4 flex flex-col justify-between gap-3 bg-white">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-navy">{u.name}</div>
                      <div className="text-xs text-gray-600">{u.email}</div>
                    </div>
                    <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-amber-100 text-amber-800">
                      Pending
                    </span>
                  </div>
                  <div className="mt-2 text-xs text-gray-700 space-y-1">
                    {u.phone && <div><span className="font-medium">Phone:</span> {u.phone}</div>}
                    {u.address && <div><span className="font-medium">Address:</span> {u.address}</div>}
                    {(u.serviceDetails?.branch || u.serviceDetails?.rank) && (
                      <div>
                        <span className="font-medium">Service:</span>{' '}
                        {[u.serviceDetails.branch, u.serviceDetails.rank].filter(Boolean).join(' • ')}
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 pt-2 border-t border-gray-100">
                  <button
                    type="button"
                    disabled={actionId === u._id}
                    onClick={() => handleDecision(u, 'approve')}
                    className="px-3 py-1.5 rounded-lg bg-green-600 text-white text-xs font-medium hover:bg-green-700 disabled:opacity-50"
                  >
                    {actionId === u._id ? 'Working...' : 'Approve & Add'}
                  </button>
                  <button
                    type="button"
                    disabled={actionId === u._id}
                    onClick={() => handleDecision(u, 'reject')}
                    className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-medium hover:bg-red-700 disabled:opacity-50"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </AdminLayout>
  )
}

function StatCard({
  title,
  value,
  to,
  hint,
  highlight = false,
}: {
  title: string
  value: number
  to: string
  hint: string
  highlight?: boolean
}) {
  return (
    <Link
      to={to}
      className={`card card-hover p-5 block ${
        highlight ? 'border-amber-300 bg-amber-50/50' : ''
      }`}
    >
      <div className="text-gray-600 text-xs font-semibold uppercase tracking-wide">{title}</div>
      <div className={`text-3xl font-bold mt-1 ${highlight ? 'text-amber-700' : 'text-navy'}`}>
        {value}
      </div>
      <div className="text-xs text-gray-500 mt-1">{hint}</div>
    </Link>
  )
}
