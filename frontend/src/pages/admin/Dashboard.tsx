import { useEffect, useState } from 'react'
import { api } from '../../services/api'
import { Link } from 'react-router-dom'

export default function Dashboard() {
  const [stats, setStats] = useState({ notifications: 0, events: 0, members: 0, pendingRegistrations: 0 })
  useEffect(() => {
    Promise.all([
      api.get('/notifications'),
      api.get('/events'),
      api.get('/members'),
      api.get('/members/registrations?status=pending').catch(() => ({ data: [] })),
    ]).then(([n, e, m, p]) => setStats({
      notifications: n.data.length,
      events: e.data.length,
      members: m.data.length,
      pendingRegistrations: p.data.length,
    }))
    .catch(() => {})
  }, [])

  return (
    <div className="bg-gray-50 min-h-screen py-10 px-4">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold text-navy font-serif">Admin Dashboard</h1>
        <div className="grid md:grid-cols-4 gap-6 mt-6">
          <Card title="Notifications" value={stats.notifications} to="/admin/notifications" />
          <Card title="Events" value={stats.events} to="/admin/events" />
          <Card title="Members" value={stats.members} to="/admin/members" />
          <Card title="Pending Approvals" value={stats.pendingRegistrations} to="/admin/members" />
        </div>
      </div>
    </div>
  )
}

function Card({ title, value, to }: { title: string, value: number, to: string }) {
  return (
    <Link to={to} className="card card-hover p-6 block">
      <div className="text-gray-500 text-sm font-medium">{title}</div>
      <div className="text-3xl font-bold text-navy mt-1">{value}</div>
    </Link>
  )
}