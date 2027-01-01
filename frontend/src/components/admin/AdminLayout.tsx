import { ReactNode, useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { api } from '../../services/api'

interface AdminLayoutProps {
  title: string
  subtitle?: string
  pendingCountOverride?: number
  actions?: ReactNode
  children: ReactNode
}

export default function AdminLayout({
  title,
  subtitle,
  pendingCountOverride,
  actions,
  children,
}: AdminLayoutProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const [fetchedPending, setFetchedPending] = useState(0)

  useEffect(() => {
    if (pendingCountOverride !== undefined) return
    api
      .get('/members/registrations?status=pending')
      .then((r) => setFetchedPending(Array.isArray(r.data) ? r.data.length : 0))
      .catch(() => {})
  }, [pendingCountOverride, location.pathname])

  const pendingCount = pendingCountOverride ?? fetchedPending

  const handleLogout = () => {
    localStorage.removeItem('admin-token')
    window.dispatchEvent(new Event('storage'))
    navigate('/admin/login')
  }

  const navItems = [
    { path: '/admin', label: 'Overview', exact: true },
    { path: '/admin/members', label: 'Members & Approvals', badge: pendingCount },
    { path: '/admin/events', label: 'Events' },
    { path: '/admin/notifications', label: 'Notifications' },
  ]

  const isActive = (path: string, exact?: boolean) =>
    exact ? location.pathname === path : location.pathname.startsWith(path)

  return (
    <div className="bg-gray-50 min-h-screen">
      {/* Admin Top Navigation Bar */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-20 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {navItems.map((item) => {
              const active = isActive(item.path, item.exact)
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition ${
                    active
                      ? 'bg-navy text-white shadow-soft'
                      : 'text-gray-700 hover:bg-gray-100 hover:text-navy'
                  }`}
                >
                  <span>{item.label}</span>
                  {typeof item.badge === 'number' && item.badge > 0 && (
                    <span
                      className={`px-2 py-0.5 text-xs rounded-full font-semibold ${
                        active
                          ? 'bg-saffron text-white'
                          : 'bg-amber-100 text-amber-900'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>
              )
            })}
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="px-3.5 py-2 rounded-lg text-sm font-medium text-red-600 border border-red-200 hover:bg-red-50 transition"
          >
            Logout
          </button>
        </div>
      </div>

      {/* Page Header & Content */}
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-navy font-serif">{title}</h1>
            {subtitle && <p className="text-sm text-gray-600 mt-1">{subtitle}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>

        {children}
      </div>
    </div>
  )
}
