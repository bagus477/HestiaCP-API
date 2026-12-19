import { Navigate, Outlet, useLocation } from 'react-router-dom'

import DashboardLayout from './DashboardLayout'
import { isLoggedIn } from '../services/auth'

// Semua halaman di dalam layout ini hanya bisa dibuka setelah login.
export default function PrivateLayout() {
  const location = useLocation()

  if (!isLoggedIn()) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  return (
    <DashboardLayout>
      <Outlet />
    </DashboardLayout>
  )
}