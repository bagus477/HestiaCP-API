import api from './api'

// Mode dummy dipakai selama backend belum siap (sama seperti api.js).
const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false'
const KEY = 'nexhost_databases'

export const DB_TYPES = ['MySQL', 'MariaDB']

// sizeMb dalam MB, status: 'active' | 'suspended'
const seed = [
  { id: 'd1', name: 'alvin_db', user: 'alvin_user', host: 'localhost', type: 'MySQL', sizeMb: 248, status: 'active', createdAt: '2026-11-12' },
  { id: 'd2', name: 'user01_db', user: 'alvin_user', host: 'localhost', type: 'MariaDB', sizeMb: 128, status: 'active', createdAt: '2026-11-13' },
  { id: 'd3', name: 'user02_db', user: 'alvin_user', host: 'localhost', type: 'MySQL', sizeMb: 512, status: 'suspended', createdAt: '2026-11-15' },
  { id: 'd4', name: 'website_db', user: 'alvin_user', host: 'localhost', type: 'MySQL', sizeMb: 1024, status: 'active', createdAt: '2026-11-16' },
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

export async function getDatabases() {
  if (USE_MOCK) {
    await delay()
    return load()
  }
  const { data } = await api.get('/databases')
  return data
}

// input: { name, user, password, type, host }
export async function createDatabase(input) {
  if (USE_MOCK) {
    await delay(400)
    const list = load()
    if (list.some((d) => d.name === input.name)) throw new Error('Nama database sudah digunakan.')
    // password sengaja tidak disimpan di mode dummy
    // eslint-disable-next-line no-unused-vars
    const { password, ...rest } = input
    const item = { ...rest, id: `d${Date.now()}`, sizeMb: 1, status: 'active', createdAt: new Date().toISOString().slice(0, 10) }
    save([...list, item])
    return item
  }
  const { data } = await api.post('/databases', input)
  return data
}

export async function changeDatabasePassword(id, password) {
  if (USE_MOCK) {
    await delay(400)
    return password.length // password tidak disimpan di mode dummy
  }
  await api.put(`/databases/${id}/password`, { password })
}

export async function setDatabaseStatus(id, status) {
  if (USE_MOCK) {
    await delay(200)
    save(load().map((d) => (d.id === id ? { ...d, status } : d)))
    return
  }
  await api.patch(`/databases/${id}/status`, { status })
}

export async function deleteDatabase(id) {
  if (USE_MOCK) {
    await delay(200)
    save(load().filter((d) => d.id !== id))
    return
  }
  await api.delete(`/databases/${id}`)
}