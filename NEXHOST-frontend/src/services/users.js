import api from './api'

// Mode dummy dipakai selama backend belum siap (sama seperti api.js).
const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false'
const KEY = 'nexhost_users'

// Kuota bawaan tiap paket (disk & bandwidth dalam GB)
export const PACKAGES = {
  Starter: { disk: 5, bandwidth: 25 },
  Basic: { disk: 5, bandwidth: 50 },
  Premium: { disk: 10, bandwidth: 100 },
}

// diskUsed dalam MB, diskQuota & bandwidth dalam GB, status: 'active' | 'suspended'
const seed = [
  { id: 'u1', username: 'bagus', email: 'bagus@example.com', plan: 'Premium', domain: 'birdsongcafe.com', diskQuota: 10, diskUsed: 2560, bandwidth: 100, status: 'active', createdAt: '2026-11-15' },
  { id: 'u2', username: 'yanto', email: 'yanto@example.com', plan: 'Basic', domain: 'yanto.my.id', diskQuota: 5, diskUsed: 350, bandwidth: 50, status: 'active', createdAt: '2026-11-16' },
  { id: 'u3', username: 'dani', email: 'dani@example.com', plan: 'Starter', domain: 'dani.web.id', diskQuota: 5, diskUsed: 1229, bandwidth: 25, status: 'suspended', createdAt: '2026-11-19' },
  { id: 'u4', username: 'tommy', email: 'tommy@example.com', plan: 'Starter', domain: 'tommy.tkj', diskQuota: 5, diskUsed: 1536, bandwidth: 25, status: 'active', createdAt: '2026-11-18' },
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

export async function getUsers() {
  if (USE_MOCK) {
    await delay()
    return load()
  }
  const { data } = await api.get('/users')
  return data
}

export async function getUserById(id) {
  if (USE_MOCK) {
    await delay(150)
    const found = load().find((u) => u.id === id)
    if (!found) throw new Error('Pengguna tidak ditemukan.')
    return found
  }
  const { data } = await api.get(`/users/${id}`)
  return data
}

export async function createUser(input) {
  if (USE_MOCK) {
    await delay(400)
    const list = load()
    if (list.some((u) => u.username === input.username)) throw new Error('Username sudah digunakan.')
    if (list.some((u) => u.email === input.email)) throw new Error('Email sudah digunakan.')
    // password sengaja tidak disimpan di mode dummy
    // eslint-disable-next-line no-unused-vars
    const { password, ...rest } = input
    const user = { ...rest, id: `u${Date.now()}`, diskUsed: 0, createdAt: new Date().toISOString().slice(0, 10) }
    save([user, ...list])
    return user
  }
  const { data } = await api.post('/users', input)
  return data
}

export async function updateUser(id, input) {
  if (USE_MOCK) {
    await delay(400)
    const list = load()
    if (list.some((u) => u.id !== id && u.email === input.email)) throw new Error('Email sudah digunakan.')
    // eslint-disable-next-line no-unused-vars
    const { password, ...rest } = input
    const next = list.map((u) => (u.id === id ? { ...u, ...rest } : u))
    save(next)
    return next.find((u) => u.id === id)
  }
  const { data } = await api.put(`/users/${id}`, input)
  return data
}

export async function setUserStatus(id, status) {
  if (USE_MOCK) {
    await delay(150)
    save(load().map((u) => (u.id === id ? { ...u, status } : u)))
    return
  }
  await api.patch(`/users/${id}/status`, { status })
}

export async function deleteUser(id) {
  if (USE_MOCK) {
    await delay(150)
    save(load().filter((u) => u.id !== id))
    return
  }
  await api.delete(`/users/${id}`)
}
