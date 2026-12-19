import api from './api'
import { getUser } from './auth'

// Mode dummy dipakai selama backend belum siap (sama seperti api.js).
const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false'
const KEY = 'nexhost_dns'

export const RECORD_TYPES = [
  { value: 'A', description: 'Menghubungkan domain ke IPv4.' },
  { value: 'AAAA', description: 'Menghubungkan domain ke IPv6.' },
  { value: 'CNAME', description: 'Mengarahkan domain ke domain lain.' },
  { value: 'MX', description: 'Menentukan server penerima email.' },
  { value: 'TXT', description: 'Menyimpan informasi teks DNS.' },
]

export const NAMESERVERS = { primary: 'ns1.nexhost.id', secondary: 'ns2.nexhost.id' }

// ---------- Validasi ----------
const IPV4 = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/
const IPV6 = /^(?=.*:.*:)[0-9a-f:]{2,39}$/i
const HOST = /^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i
const NAME = /^(@|\*|[a-z0-9_]([a-z0-9_.-]*[a-z0-9_])?)$/i

export const isIPv4 = (v) => IPV4.test(v.trim())
export const isDomain = (v) => HOST.test(v.trim())

export function validateRecord({ type, name, value, ttl, priority }) {
  const n = name.trim()
  const v = value.trim()
  if (!NAME.test(n)) return 'Nama/host tidak valid. Gunakan @ atau nama seperti www.'

  if (type === 'A' && !IPV4.test(v)) return 'Nilai record A harus berupa alamat IPv4, contoh: 192.168.1.10'
  if (type === 'AAAA' && !IPV6.test(v)) return 'Nilai record AAAA harus berupa alamat IPv6, contoh: 2001:db8::1'
  if (type === 'CNAME') {
    if (n === '@') return 'Record CNAME tidak boleh memakai nama @.'
    if (!HOST.test(v)) return 'Nilai CNAME harus berupa nama domain, contoh: contoh.com'
  }
  if (type === 'MX') {
    if (!HOST.test(v)) return 'Nilai MX harus berupa nama domain mail server, contoh: mail.contoh.com'
    const p = Number(priority)
    if (priority === '' || priority == null || !Number.isInteger(p) || p < 0 || p > 65535) {
      return 'Prioritas MX harus bilangan bulat 0-65535.'
    }
  }
  if (type === 'TXT' && !v) return 'Nilai TXT wajib diisi.'

  const t = Number(ttl)
  if (!Number.isInteger(t) || t < 60 || t > 86400) return 'TTL harus bilangan bulat 60-86400 detik.'
  return ''
}

export function normalizeRecord({ type, name, value, ttl, priority }) {
  return {
    type,
    name: name.trim().toLowerCase(),
    value: value.trim(),
    ttl: Number(ttl),
    priority: type === 'MX' ? Number(priority) : null,
  }
}

export const sameRecord = (a, b) =>
  a.type === b.type && a.name === b.name && a.value.toLowerCase() === b.value.toLowerCase()

// "3600 detik = 1 jam"
export function humanTtl(t) {
  const n = Number(t)
  if (!Number.isInteger(n) || n <= 0) return ''
  if (n % 86400 === 0) return `${n} detik = ${n / 86400} hari`
  if (n % 3600 === 0) return `${n} detik = ${n / 3600} jam`
  if (n % 60 === 0) return `${n} detik = ${n / 60} menit`
  return `${n} detik`
}

// ---------- Data dummy ----------
let counter = 0
const rec = (type, name, value, priority = null, ttl = 3600) => ({
  id: `r${Date.now().toString(36)}${(counter++).toString(36)}`,
  type, name, value, ttl, priority,
})

function makeSeed() {
  const zone = (domain, owner, ip, records) => ({
    domain, owner, status: 'active', ip, ns1: `ns1.${domain}`, ns2: `ns2.${domain}`, records,
  })
  const spf = () => rec('TXT', '@', 'v=spf1 mx -all')
  return [
    zone('birdsongcafe.com', 'Bagus', '192.168.1.10', [
      rec('A', '@', '192.168.1.10'), rec('CNAME', 'www', 'birdsongcafe.com'),
      rec('MX', '@', 'mail.birdsongcafe.com', 10), rec('A', 'mail', '192.168.1.20'),
      spf(), rec('AAAA', '@', '2001:db8::10'), rec('CNAME', 'ftp', 'birdsongcafe.com'),
      rec('TXT', '_dmarc', 'v=DMARC1; p=none'),
    ]),
    zone('novaro.com', 'Yanto', '192.168.1.11', [
      rec('A', '@', '192.168.1.11'), rec('CNAME', 'www', 'novaro.com'),
      rec('MX', '@', 'mail.novaro.com', 10), rec('A', 'mail', '192.168.1.21'),
      spf(), rec('A', 'api', '192.168.1.31'), rec('A', 'app', '192.168.1.32'),
      rec('CNAME', 'blog', 'novaro.com'), rec('CNAME', 'shop', 'novaro.com'),
      rec('TXT', '_dmarc', 'v=DMARC1; p=none'), rec('A', 'staging', '192.168.1.33'),
      rec('AAAA', '@', '2001:db8::11'),
    ]),
    zone('flowmint.com', 'Dani', '192.168.1.12', [
      rec('A', '@', '192.168.1.12'), rec('CNAME', 'www', 'flowmint.com'),
      rec('MX', '@', 'mail.flowmint.com', 10), rec('A', 'mail', '192.168.1.22'), spf(),
    ]),
    zone('growlio.com', 'Tommy', '192.168.1.13', [
      rec('A', '@', '192.168.1.13'), rec('CNAME', 'www', 'growlio.com'),
      rec('MX', '@', 'mail.growlio.com', 10), rec('A', 'mail', '192.168.1.23'), spf(),
      rec('A', 'cdn', '192.168.1.34'), rec('CNAME', 'docs', 'growlio.com'),
    ]),
  ]
}

const delay = (ms = 250) => new Promise((r) => setTimeout(r, ms))

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY))
    if (Array.isArray(saved)) return saved
  } catch {
    /* data rusak -> pakai seed */
  }
  const seed = makeSeed()
  localStorage.setItem(KEY, JSON.stringify(seed))
  return seed
}

const save = (list) => localStorage.setItem(KEY, JSON.stringify(list))

// ---------- API ----------
export async function getZones() {
  if (USE_MOCK) {
    await delay()
    return load()
  }
  const { data } = await api.get('/dns/zones')
  return data
}

export async function getZone(domain) {
  if (USE_MOCK) {
    await delay(150)
    const zone = load().find((z) => z.domain === domain)
    if (!zone) throw new Error('DNS zone tidak ditemukan.')
    return zone
  }
  const { data } = await api.get(`/dns/zones/${domain}`)
  return data
}

// input: { domain, ip, records: [{type,name,value,ttl,priority}] }
export async function createZone({ domain, ip, records }) {
  if (USE_MOCK) {
    await delay(400)
    const list = load()
    const d = domain.trim().toLowerCase()
    if (list.some((z) => z.domain === d)) throw new Error('Domain tersebut sudah terdaftar sebagai DNS zone.')

    // record A untuk "@" dibuat otomatis dari IP Address
    const base = rec('A', '@', ip.trim())
    const extra = records.filter((r) => !sameRecord(r, base)).map((r) => ({ ...r, id: rec('A', '', '').id }))
    const zone = {
      domain: d,
      owner: getUser()?.name ?? 'Admin',
      status: 'active',
      ip: ip.trim(),
      ns1: `ns1.${d}`,
      ns2: `ns2.${d}`,
      records: [base, ...extra],
    }
    save([...list, zone])
    return zone
  }
  const { data } = await api.post('/dns/zones', { domain, ip, records })
  return data
}

export async function addRecord(domain, record) {
  if (USE_MOCK) {
    await delay(300)
    const list = load()
    const zone = list.find((z) => z.domain === domain)
    if (!zone) throw new Error('DNS zone tidak ditemukan.')
    if (zone.records.some((r) => sameRecord(r, record))) throw new Error('Record yang sama sudah ada di zone ini.')
    zone.records.push({ ...record, id: rec('A', '', '').id })
    save(list)
    return zone
  }
  const { data } = await api.post(`/dns/zones/${domain}/records`, record)
  return data
}

export async function deleteRecord(domain, id) {
  if (USE_MOCK) {
    await delay(150)
    const list = load()
    const zone = list.find((z) => z.domain === domain)
    if (zone) zone.records = zone.records.filter((r) => r.id !== id)
    save(list)
    return
  }
  await api.delete(`/dns/zones/${domain}/records/${id}`)
}