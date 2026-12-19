import axios from 'axios'

// Atur lewat file .env:
//   VITE_API_URL=http://localhost:8000/api
//   VITE_USE_MOCK=false   (default: true, pakai data dummy selama backend belum siap)
const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 8000,
})

// ---- Data dummy (sesuai desain Figma) ----
const mockDashboard = {
  stats: [
    { key: 'users', title: 'Total Pengguna', value: 120, growth: '+2%' },
    { key: 'domains', title: 'Domain Web', value: 150, growth: '+1%' },
    { key: 'websites', title: 'Website Aktif', value: 15, growth: '+8%' },
    { key: 'databases', title: 'Total Database', value: 85, growth: '+6%' },
  ],
  server: {
    hostname: 'server.nexhost.local',
    os: 'Debian 12',
    ip: '192.168.1.10',
    virtualization: 'KVM',
  },
  resources: [
    { name: 'CPU', value: 62 },
    { name: 'RAM', value: 76 },
    { name: 'Disk', value: 46 },
    { name: 'Jaringan', value: 42 },
  ],
  services: [
    { key: 'web', name: 'Web Server', active: true },
    { key: 'database', name: 'Database', active: true },
    { key: 'dns', name: 'DNS Server', active: true },
    { key: 'mail', name: 'Mail Server', active: false },
    { key: 'ssh', name: 'SSH Service', active: true },
  ],
  activity: {
    time: '22/11/2026, 16:40:12',
    text: 'Pengguna baru ditambahkan',
    user: 'Admin',
  },
}

const mockActivities = [
  { id: 1, type: 'user', title: 'Pengguna baru ditambahkan', description: 'Admin menambahkan pengguna baru', time: 'Hari ini, 16:40' },
  { id: 2, type: 'website', title: 'Website berhasil dibuat', description: 'user.tkj berhasil ditambahkan', time: 'Hari ini, 15:45' },
  { id: 3, type: 'database', title: 'Database dibuat', description: 'Database db_user berhasil dibuat', time: 'Hari ini, 14:20' },
  { id: 4, type: 'ssl', title: 'SSL berhasil diaktifkan', description: 'SSL untuk user.tkj telah aktif', time: 'Hari ini, 13:10' },
  { id: 5, type: 'server', title: 'Layanan server dimulai ulang', description: 'Web Server berhasil dijalankan kembali', time: 'Hari ini, 09:15' },
]

export async function getActivities() {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 300))
    return structuredClone(mockActivities)
  }
  const { data } = await api.get('/activities')
  return data
}

export async function getDashboard() {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 400)) // simulasi jaringan
    return structuredClone(mockDashboard)
  }
  const { data } = await api.get('/dashboard')
  return data
}

export default api