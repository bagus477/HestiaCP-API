import api from './api'

// Mode dummy dipakai selama backend belum siap (sama seperti api.js).
const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false'
const KEY = 'nexhost_websites'

export const SITE_TYPES = ['WordPress', 'Laravel', 'Joomla']
export const PHP_VERSIONS = ['7.4', '8.0', '8.1', '8.2', '8.3']

// status: 'active' | 'inactive'
const seed = [
  { id: 'w1', domain: 'birdsongcafe.com', owner: 'bagus', type: 'WordPress', php: '8.2', status: 'active', ssl: true, createdAt: '2026-11-15' },
  { id: 'w2', domain: 'novaro.com', owner: 'yanto', type: 'Laravel', php: '8.2', status: 'active', ssl: true, createdAt: '2026-11-16' },
  { id: 'w3', domain: 'flowmint.com', owner: 'tommy', type: 'WordPress', php: '8.2', status: 'active', ssl: true, createdAt: '2026-11-18' },
  { id: 'w4', domain: 'growlio.com', owner: 'dani', type: 'Joomla', php: '8.2', status: 'inactive', ssl: false, createdAt: '2026-11-19' },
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

export async function getWebsites() {
  if (USE_MOCK) {
    await delay()
    return load()
  }
  const { data } = await api.get('/websites')
  return data
}

export async function createWebsite(input) {
  if (USE_MOCK) {
    await delay(400)
    const list = load()
    if (list.some((w) => w.domain === input.domain)) throw new Error('Domain sudah terdaftar.')
    const site = {
      ...input,
      id: `w${Date.now()}`,
      status: 'active',
      ssl: false,
      createdAt: new Date().toISOString().slice(0, 10),
    }
    save([site, ...list])
    return site
  }
  const { data } = await api.post('/websites', input)
  return data
}

// patch boleh berisi: php, ssl, status
export async function updateWebsite(id, patch) {
  if (USE_MOCK) {
    await delay(300)
    save(load().map((w) => (w.id === id ? { ...w, ...patch } : w)))
    return
  }
  await api.patch(`/websites/${id}`, patch)
}

export async function deleteWebsite(id) {
  if (USE_MOCK) {
    await delay(150)
    save(load().filter((w) => w.id !== id))
    return
  }
  await api.delete(`/websites/${id}`)
}