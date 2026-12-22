import api from './api'

// Mode dummy dipakai selama backend belum siap (sama seperti api.js).
const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false'
const KEY = 'nexhost_backups'

export const BACKUP_COMPONENTS = [
  { name: 'Home Directory', description: 'Mencadangkan file website dan file pengguna.' },
  { name: 'MySQL Databases', description: 'Mencadangkan database MySQL.' },
  { name: 'Email Forwarders', description: 'Mencadangkan pengaturan penerusan email.' },
  { name: 'Email Filters', description: 'Mencadangkan aturan penyaringan email.' },
]

// sizeMb dalam MB
const seed = [
  { id: 'b1', file: 'backup_bagus.tar', user: 'bagus', type: 'Full Backup', sizeMb: 1229, createdAt: '2026-11-28' },
  { id: 'b2', file: 'backup_yanto.tar', user: 'yanto', type: 'Full Backup', sizeMb: 2355, createdAt: '2026-11-27' },
  { id: 'b3', file: 'backup_dani.tar', user: 'dani', type: 'Full Backup', sizeMb: 850, createdAt: '2026-11-25' },
  { id: 'b4', file: 'backup_tommy.tar', user: 'tommy', type: 'Full Backup', sizeMb: 1434, createdAt: '2026-11-24' },
]

const delay = (ms = 250) => new Promise((r) => setTimeout(r, ms))

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY))
    if (Array.isArray(saved)) return saved
  } catch {
    /* data rusak -> pakai seed */
  }
  localStorage.setItem(KEY, JSON.stringify(seed))
  return structuredClone(seed)
}

const save = (list) => localStorage.setItem(KEY, JSON.stringify(list))

// ukuran dummy yang konsisten untuk tiap pengguna (400 - 2400 MB)
function fakeSize(user) {
  let h = 0
  for (const c of user) h = (h * 31 + c.charCodeAt(0)) % 2000
  return 400 + h
}

export async function getBackups() {
  if (USE_MOCK) {
    await delay()
    return load()
  }
  const { data } = await api.get('/backups')
  return data
}

export async function getBackup(id) {
  if (USE_MOCK) {
    await delay(150)
    const found = load().find((b) => b.id === id)
    if (!found) throw new Error('Backup tidak ditemukan.')
    return found
  }
  const { data } = await api.get(`/backups/${id}`)
  return data
}

// input: { user } -> membuat Full Backup untuk pengguna tersebut
export async function createBackup({ user }) {
  if (USE_MOCK) {
    await delay(1500) // simulasi proses backup
    const list = load()
    let file = `backup_${user}.tar`
    for (let n = 2; list.some((b) => b.file === file); n++) file = `backup_${user}_${n}.tar`
    const item = {
      id: `b${Date.now()}`,
      file,
      user,
      type: 'Full Backup',
      sizeMb: fakeSize(user),
      createdAt: new Date().toISOString().slice(0, 10),
    }
    save([item, ...list])
    return item
  }
  const { data } = await api.post('/backups', { user, type: 'full' })
  return data
}

export async function deleteBackup(id) {
  if (USE_MOCK) {
    await delay(200)
    save(load().filter((b) => b.id !== id))
    return
  }
  await api.delete(`/backups/${id}`)
}