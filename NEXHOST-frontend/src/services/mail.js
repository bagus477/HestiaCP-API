import api from './api'

// Mode dummy dipakai selama backend belum siap (sama seperti api.js).
const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false'
const KEY = 'nexhost_mail'

// status: 'active' | 'inactive'; accounts = jumlah akun email di domain tersebut
const seed = [
  { id: 'm1', domain: 'nexhost.com', owner: 'bagus', ssl: true, dkim: true, accounts: 8, status: 'active', createdAt: '2026-11-10' },
  { id: 'm2', domain: 'yanto.com', owner: 'yanto', ssl: true, dkim: true, accounts: 5, status: 'active', createdAt: '2026-11-12' },
  { id: 'm3', domain: 'websiteku.com', owner: 'dani', ssl: false, dkim: true, accounts: 3, status: 'active', createdAt: '2026-11-14' },
  { id: 'm4', domain: 'user.com', owner: 'tommy', ssl: true, dkim: false, accounts: 1, status: 'active', createdAt: '2026-11-17' },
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

export async function getMailDomains() {
  if (USE_MOCK) {
    await delay()
    return load()
  }
  const { data } = await api.get('/mail/domains')
  return data
}

// input: { domain, owner, ssl, dkim }
export async function createMailDomain(input) {
  if (USE_MOCK) {
    await delay(400)
    const list = load()
    if (list.some((m) => m.domain === input.domain)) throw new Error('Domain email sudah terdaftar.')
    const item = {
      ...input,
      id: `m${Date.now()}`,
      accounts: 0,
      status: 'active',
      createdAt: new Date().toISOString().slice(0, 10),
    }
    save([...list, item])
    return item
  }
  const { data } = await api.post('/mail/domains', input)
  return data
}

// patch boleh berisi: ssl, dkim, status, accounts
export async function updateMailDomain(id, patch) {
  if (USE_MOCK) {
    await delay(300)
    save(load().map((m) => (m.id === id ? { ...m, ...patch } : m)))
    return
  }
  await api.patch(`/mail/domains/${id}`, patch)
}

export async function deleteMailDomain(id) {
  if (USE_MOCK) {
    await delay(150)
    save(load().filter((m) => m.id !== id))
    return
  }
  await api.delete(`/mail/domains/${id}`)
}