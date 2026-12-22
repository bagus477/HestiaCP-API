import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Mail as MailIcon, Globe, Search, Plus, ArrowRight } from 'lucide-react'

import { getMailDomains, updateMailDomain, deleteMailDomain } from '../services/mail'

const PAGE_SIZE = 4
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)

function SummaryCard({ title, value, icon: Icon }) {
  return (
    <div className="bg-white border border-gray-400 rounded-2xl shadow-md px-4 py-3">
      <Icon size={22} className="text-orange-500" />
      <p className="text-gray-600 font-semibold text-[15px] mt-1">{title}</p>
      <p className="text-2xl font-bold text-gray-950 leading-tight">{value}</p>
    </div>
  )
}

function FlagBadge({ label, on }) {
  return (
    <span className={`${on ? 'bg-green-300' : 'bg-red-300'} text-gray-900 text-[10px] font-semibold rounded-full px-3 py-0.5 whitespace-nowrap`}>
      {label} {on ? 'Aktif' : 'Tidak Aktif'}
    </span>
  )
}

function ManageDialog({ item, onClose, onSaved, onDeleted }) {
  const [form, setForm] = useState({ ssl: item.ssl, dkim: item.dkim, status: item.status, accounts: String(item.accounts) })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    const accounts = Number(form.accounts)
    if (!Number.isInteger(accounts) || accounts < 0) return setError('Jumlah akun email harus bilangan bulat 0 atau lebih.')
    setSaving(true)
    setError('')
    try {
      await updateMailDomain(item.id, { ssl: form.ssl, dkim: form.dkim, status: form.status, accounts })
      onSaved(`Pengaturan "${item.domain}" disimpan.`)
    } catch {
      setError('Gagal menyimpan pengaturan.')
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!window.confirm(`Hapus domain email "${item.domain}"? Tindakan ini tidak bisa dibatalkan.`)) return
    await deleteMailDomain(item.id)
    onDeleted(`Domain email "${item.domain}" dihapus.`)
  }

  const field = 'w-full h-11 border border-gray-900 rounded-lg px-3 bg-white text-gray-900 outline-none focus:border-[#F59E0B] focus:ring-[3px] focus:ring-[#F59E0B]/20'

  return (
    <div className="fixed inset-0 z-[60] bg-black/40 grid place-items-center p-4" onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <form onSubmit={submit} role="dialog" aria-modal="true" aria-labelledby="mail-manage-title" className="bg-white rounded-2xl shadow-xl w-full max-w-[420px] p-6 space-y-4">
        <div>
          <h2 id="mail-manage-title" className="text-xl font-bold">Kelola Domain Email</h2>
          <p className="text-sm text-gray-500">{item.domain} · pemilik {cap(item.owner)}</p>
        </div>

        <label className="block text-sm font-semibold text-gray-600">
          Status
          <select autoFocus value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className={`${field} mt-1`}>
            <option value="active">Aktif</option>
            <option value="inactive">Tidak Aktif</option>
          </select>
        </label>

        <label className="block text-sm font-semibold text-gray-600">
          Jumlah Akun Email
          <input type="number" min="0" value={form.accounts} onChange={(e) => setForm({ ...form, accounts: e.target.value })} className={`${field} mt-1`} />
        </label>

        <div className="space-y-3">
          {[['ssl', 'SSL aktif'], ['dkim', 'DKIM aktif']].map(([k, text]) => (
            <label key={k} className="flex items-center gap-3 text-sm font-semibold text-gray-800">
              <input type="checkbox" checked={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.checked })} className="w-5 h-5 accent-[#F59E0B]" />
              {text}
            </label>
          ))}
        </div>

        {error && <p role="alert" className="text-sm font-medium text-red-600">{error}</p>}

        <div className="flex items-center gap-3 pt-2">
          <button type="button" onClick={remove} className="mr-auto px-4 py-2 rounded-full border border-red-500 text-red-600 font-semibold hover:bg-red-50">
            Hapus
          </button>
          <button type="button" onClick={onClose} className="px-5 py-2 rounded-full border border-gray-400 font-semibold hover:bg-gray-100">Batal</button>
          <button type="submit" disabled={saving} className="px-5 py-2 rounded-full bg-[#F59E0B] hover:bg-[#de8500] text-white font-bold disabled:opacity-60">
            {saving ? 'Menyimpan...' : 'Simpan'}
          </button>
        </div>
      </form>
    </div>
  )
}

export default function Mail() {
  const navigate = useNavigate()
  const location = useLocation()

  const [items, setItems] = useState(null)
  const [failed, setFailed] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [managing, setManaging] = useState(null)
  const [notice, setNotice] = useState(location.state?.notice ?? '')

  useEffect(() => {
    let cancelled = false
    getMailDomains()
      .then((d) => !cancelled && setItems(d))
      .catch(() => !cancelled && setFailed(true))
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  // hapus state di history supaya pesan tidak muncul lagi setelah refresh
  useEffect(() => {
    if (location.state?.notice) navigate(location.pathname, { replace: true, state: null })
  }, [location, navigate])

  const all = items ?? []
  const keyword = query.trim().toLowerCase()
  const filtered = all.filter((m) => m.domain.includes(keyword))
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const current = Math.min(page, pageCount)
  const start = (current - 1) * PAGE_SIZE
  const rows = filtered.slice(start, start + PAGE_SIZE)
  const totalAccounts = all.reduce((sum, m) => sum + m.accounts, 0)

  const reload = (message) => {
    setNotice(message)
    setReloadKey((k) => k + 1)
  }

  return (
    <div>
      <h1 className="flex items-center gap-3 text-2xl font-semibold text-gray-900">
        <MailIcon size={26} />
        Mail Management
      </h1>
      <p className="text-gray-500 mt-2 text-sm">Kelola domain email dan layanan email pengguna.</p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mt-5">
        <SummaryCard title="Total Domain Email" value={all.length} icon={Globe} />
        <SummaryCard title="Total Akun Email" value={totalAccounts} icon={MailIcon} />
      </div>

      <section className="mt-6 bg-white border border-gray-400 rounded-2xl p-5">
        <div className="flex items-center gap-3">
          <MailIcon size={30} className="text-orange-500" />
          <h2 className="font-bold text-lg text-gray-950">Daftar Domain Email</h2>
          <span className="ml-auto bg-green-400 text-gray-900 text-xs font-bold rounded-full px-3 py-1">
            {all.length} Domain
          </span>
        </div>

        <label className="mt-4 h-[44px] bg-gray-100 rounded-xl flex items-center gap-3 px-4 focus-within:ring-2 focus-within:ring-[#F59E0B]">
          <Search size={18} className="text-gray-700 shrink-0" />
          <input
            type="search"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setPage(1) }}
            placeholder="Cari domain email..."
            aria-label="Cari domain email"
            className="w-full bg-transparent outline-none text-sm text-gray-800 placeholder:text-gray-500"
          />
        </label>

        <Link to="/mail/new" className="mt-5 flex items-center justify-center gap-2 h-[52px] rounded-lg bg-[#FFA033] hover:bg-[#F59E0B] text-white font-semibold shadow-md">
          <Plus size={16} strokeWidth={3} /> Tambah Domain Email
        </Link>

        {notice && <p role="status" className="mt-4 text-sm font-medium text-green-700">{notice}</p>}
        {failed && <p role="alert" className="mt-4 text-sm text-red-600">Data domain email tidak bisa dimuat. Coba lagi nanti.</p>}
        {!failed && !items && <p role="status" className="mt-4 text-sm text-gray-500">Memuat data...</p>}
        {items && rows.length === 0 && (
          <p role="status" className="mt-4 text-sm text-gray-500">
            {all.length === 0 ? 'Belum ada domain email.' : 'Tidak ada domain yang cocok dengan pencarian.'}
          </p>
        )}

        <ul className="mt-5 space-y-6">
          {rows.map((m) => (
            <li key={m.id} className="grid grid-cols-[1fr_auto] gap-3 border border-gray-900 rounded-lg px-3 py-3">
              <div className="flex flex-col justify-between min-h-[84px]">
                <div className="flex items-start gap-3">
                  <span className="w-10 h-10 rounded-lg bg-blue-100 text-blue-600 grid place-items-center shrink-0"><Globe size={24} /></span>
                  <div className="min-w-0">
                    <div className="flex items-center flex-wrap gap-x-3 gap-y-1">
                      <p className="text-xl font-bold text-gray-950 leading-tight">{m.domain}</p>
                      <FlagBadge label="SSL" on={m.ssl} />
                      <FlagBadge label="DKIM" on={m.dkim} />
                    </div>
                    <p className="text-[15px] text-gray-900 mt-0.5">{cap(m.owner)}</p>
                  </div>
                </div>
                <p className="text-sm font-semibold text-gray-600 mt-3">{m.accounts} Akun Email</p>
              </div>

              <div className="flex flex-col items-end justify-between">
                {m.status === 'active' ? (
                  <span className="bg-green-400 text-gray-900 text-xs font-bold rounded-full px-5 py-1">Aktif</span>
                ) : (
                  <span className="bg-red-300 text-gray-900 text-xs font-bold rounded-full px-5 py-1">Tidak Aktif</span>
                )}
                <button
                  onClick={() => setManaging(m)}
                  aria-label={`Kelola ${m.domain}`}
                  className="inline-flex items-center gap-1 border border-gray-900 rounded-md px-3 py-0.5 text-sm font-bold text-orange-500 hover:bg-orange-50"
                >
                  Kelola <ArrowRight size={14} />
                </button>
              </div>
            </li>
          ))}
        </ul>

        <div className="mt-5 flex items-center justify-between gap-3 flex-wrap text-gray-800">
          <p className="ml-3 list-item list-disc list-inside text-[15px]">
            {filtered.length === 0
              ? 'Menampilkan 0 domain'
              : `Menampilkan ${start + 1}-${start + rows.length} dari ${filtered.length} domain`}
          </p>

          <nav aria-label="Halaman" className="flex items-center gap-2">
            <button disabled={current === 1} onClick={() => setPage(current - 1)} aria-label="Halaman sebelumnya" className="w-8 h-8 rounded-md bg-gray-200 font-bold disabled:opacity-50">&lt;</button>
            {Array.from({ length: pageCount }, (_, i) => i + 1).map((n) => (
              <button key={n} onClick={() => setPage(n)} aria-current={n === current ? 'page' : undefined} className={`w-8 h-8 rounded-md font-bold ${n === current ? 'bg-[#FF8C00] text-white' : 'bg-gray-200'}`}>
                {n}
              </button>
            ))}
            <button disabled={current === pageCount} onClick={() => setPage(current + 1)} aria-label="Halaman berikutnya" className="w-8 h-8 rounded-md bg-gray-200 font-bold disabled:opacity-50">&gt;</button>
          </nav>
        </div>
      </section>

      {managing && (
        <ManageDialog
          item={managing}
          onClose={() => setManaging(null)}
          onSaved={(msg) => { setManaging(null); reload(msg) }}
          onDeleted={(msg) => { setManaging(null); reload(msg) }}
        />
      )}
    </div>
  )
}