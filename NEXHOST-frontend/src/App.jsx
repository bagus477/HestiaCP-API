import { BrowserRouter, Routes, Route } from 'react-router-dom'
import PrivateLayout from './layouts/PrivateLayout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Activity from './pages/Activity'
import Profile from './pages/Profile'
import Users from './pages/Users'
import UserForm from './pages/UserForm'
import WebDomains from './pages/WebDomains'
import WebDomainForm from './pages/WebDomainForm'
import DNS from './pages/DNS'
import DNSZone from './pages/DNSZone'
import DNSZoneForm from './pages/DNSZoneForm'
import DNSRecordForm from './pages/DNSRecordForm'
import Mail from './pages/Mail'
import MailForm from './pages/MailForm'
import Databases from './pages/Databases'
import DatabaseForm from './pages/DatabaseForm'
import Backups from './pages/Backup'
import BackupDetail from './pages/BackupDetail'
import BackupForm from './pages/BackupForm'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Halaman publik */}
        <Route path="/login" element={<Login />} />

        {/* Halaman yang butuh login */}
        <Route element={<PrivateLayout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/activity" element={<Activity />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/users" element={<Users />} />
          <Route path="/users/new" element={<UserForm />} />
          <Route path="/users/:id/edit" element={<UserForm />} />
          <Route path="/website" element={<WebDomains />} />
          <Route path="/website/new" element={<WebDomainForm />} />
          <Route path="/dns" element={<DNS />} />
          <Route path="/dns/new" element={<DNSZoneForm />} />
          <Route path="/dns/:domain" element={<DNSZone />} />
          <Route path="/dns/:domain/records/new" element={<DNSRecordForm />} />
          <Route path="/mail" element={<Mail />} />
          <Route path="/mail/new" element={<MailForm />} />
          <Route path="/database" element={<Databases />} />
          <Route path="/database/new" element={<DatabaseForm />} />
          <Route path="/backups" element={<Backups />} />
          <Route path="/backups/new" element={<BackupForm />} />
          <Route path="/backups/:id" element={<BackupDetail />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}