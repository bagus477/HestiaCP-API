import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Globe,
  Users as UsersIcon,
  ShieldCheck,
  Layers,
  Plus,
  Search,
  Settings,
  EllipsisVertical,
  CircleX,
} from 'lucide-react'

import { PHP_VERSIONS, getWebsites, updateWebsite, deleteWebsite } from '../services/websites'

const PAGE_SIZE = 10

// Pengganti sementara logo merek: ganti dengan file logo asli di src/assets bila sudah ada.
const typeBadge = {
  WordPress: 'bg-sky-700',
  Laravel: 'bg-red-500',
  Joomla: 'bg-orange-500',
}

function TypeBadge({ type }) {
  return (
    <span className="inline-flex items-center gap-3">
      <span className={`${typeBadge[type] ?? 'bg-gray-500'} w-7 h-7 rounded-full text-white text-sm font-bold grid place-items-center`} aria-hidden="true">
        {type[0]}
      </span>
      <span className="text-[14px] text-gray-800">{type}</span>
    </span>
  )
}

function StatusBadge({ status }) {
  return status === 'active' ? (
    <span className="inline-flex items-center gap-1.5 bg-green-100 text-green-800 text-[11px] italic font-bold rounded-full px-3 py-1">
      <span className="w-1.5 h-1.5 rounded-full bg-green-800" /> Aktif
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 bg-red-100 text-red-800 text-[11px] italic font-bold rounded-full px-3 py-1">
      <CircleX size={12} /> Tidak Aktif
    </span>
  )
}

function SummaryCard({ title, value, children }) {
  return (
    <div className="bg-white border border-gray-400 rounded-2xl shadow-md px-4 py-3">
      <p className="text-gray-600 font-semibold text-[15px]">{title}</p>
      <div className="flex items-center gap-3 mt-3">
        {children}
        <span className="text-2xl font-bold text-gray-900">{value}</span>
      </div>
    </div>
  )
}

function ManageDialog({ site, onClose, onSaved }) {
  const [php, setPhp] = useState(site.php)
  const [ssl, setSsl] = useState(site.ssl)
  const [status, setStatus] = useState(site.status)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      await updateWebsite(site.id, { php, ssl, status })
      onSaved(`Pengaturan "${site.domain}" disimpan.`)
    } catch {
      setError('Gagal menyimpan pengaturan.')
      setSaving(false)
    }
  }

  const field = 'w-full h-11 border border-gray-900 rounded-lg px-3 bg-white outline-none focus:border-[#F59E0B] focus:ring-[3px] focus:ring-[#F59E0B]/20'

  return (
    <div className="fixed inset-0 z-[60] bg-black/40 grid place-items-center p-4" onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <form onSubmit={submit} role="dialog" aria-modal="true" aria-labelledby="manage-title" className="bg-white rounded-2xl shadow-xl w-full max-w-[420px] p-6 space-y-4">
        <div>
          <h2 id="manage-title" className="text-xl font-bold">Kelola Website</h2>
          <p className="text-sm text-gray-500">{site.domain} · {site.type} · pemilik {site.owner}</p>
        </div>

        <label className="block text-sm font-semibold text-gray-600">
          Versi PHP
          <select autoFocus value={php} onChange={(e) => setPhp(e.target.value)} className={`${field} mt-1 text-gray-900`}>
            {PHP_VERSIONS.map((v) => <option key={v}>{v}</option>)}
          </select>
        </label>

        <label className="block text-sm font-semibold text-gray-600">
          Status
          <select value={status} onChange={(e) => setStatus(e.target.value)} className={`${field} mt-1 text-gray-900`}>
            <option value="active">Aktif</option>
            <option value="inactive">Tidak Aktif</option>
          </select>
        </label>

        <label className="flex items-center gap-3 text-sm font-semibold text-gray-800">
          <input type="checkbox" checked={ssl} onChange={(e) => setSsl(e.target.checked)} className="w-5 h-5 accent-[#F59E0B]" />
          SSL aktif
        </label>

        {error && <p role="alert" className="text-sm font-medium text-red-600">{error}</p>}

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className="px-5 py-2 rounded-full border border-gray-400 font-semibold hover:bg-gray-100">Batal</button>
          <button type="submit" disabled={saving} className="px-5 py-2 rounded-full bg-[#F59E0B] hover:bg-[#de8500] text-white font-bold disabled:opacity-60">
            {saving ? 'Menyimpan...' : 'Simpan'}
          </button>
        </div>
      </form>
    </div>
  )
}

export default function WebDomains() {
  const navigate = useNavigate()
  const location = useLocation()

  const [sites, setSites] = useState(null)
  const [failed, setFailed] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [menuId, setMenuId] = useState(null)
  const [managing, setManaging] = useState(null)
  const [notice, setNotice] = useState(location.state?.notice ?? '')

  useEffect(() => {
    let cancelled = false
    getWebsites()
      .then((d) => !cancelled && setSites(d))
      .catch(() => !cancelled && setFailed(true))
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  // hapus state di history supaya pesan tidak muncul lagi setelah refresh
  useEffect(() => {
    if (location.state?.notice) navigate(location.pathname, { replace: true, state: null })
  }, [location, navigate])

  const all = sites ?? []
  const keyword = query.trim().toLowerCase()
  const filtered = all.filter((w) => w.domain.toLowerCase().includes(keyword))
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const current = Math.min(page, pageCount)
  const start = (current - 1) * PAGE_SIZE
  const rows = filtered.slice(start, start + PAGE_SIZE)

  const activeSites = all.filter((w) => w.status === 'active')
  const activeDomains = new Set(activeSites.map((w) => w.domain)).size
  const sslCount = all.filter((w) => w.ssl).length

  const reload = (message) => {
    if (message) setNotice(message)
    setReloadKey((k) => k + 1)
  }

  const toggleStatus = async (w) => {
    setMenuId(null)
    const next = w.status === 'active' ? 'inactive' : 'active'
    await updateWebsite(w.id, { status: next })
    reload(`Website "${w.domain}" ${next === 'active' ? 'diaktifkan' : 'dinonaktifkan'}.`)
  }

  const remove = async (w) => {
    setMenuId(null)
    if (!window.confirm(`Hapus website "${w.domain}"? Tindakan ini tidak bisa dibatalkan.`)) return
    await deleteWebsite(w.id)
    reload(`Website "${w.domain}" dihapus.`)
  }

  return (
    <div>
      <h1 className="flex items-center gap-3 text-2xl font-semibold text-gray-900">
        <Globe size={24} />
        Websites
      </h1>
      <p className="text-gray-500 mt-2 text-sm">Kelola website dan tools pendukung lainnya.</p>

      {/* Ringkasan */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-5">
        <SummaryCard title="Domain Aktif" value={activeDomains}>
          <span className="w-9 h-9 rounded-full bg-[#F5A623] text-white grid place-items-center"><UsersIcon size={20} /></span>
        </SummaryCard>
        <SummaryCard title="Website Aktif" value={activeSites.length}>
          <span className="w-9 h-9 rounded-lg bg-blue-100 text-blue-600 grid place-items-center"><Globe size={22} /></span>
        </SummaryCard>
        <SummaryCard title="SSL Aktif" value={sslCount}>
          <ShieldCheck size={34} className="text-green-500" fill="currentColor" stroke="white" />
        </SummaryCard>
      </div>

      {/* Daftar website */}
      <section className="mt-6 bg-white border border-gray-400 rounded-2xl">
        <div className="flex items-center gap-3 px-5 pt-5">
          <Layers size={30} className="text-orange-500" />
          <h2 className="font-bold text-lg text-gray-950">Daftar Website</h2>
          <Link to="/website/new" className="ml-auto inline-flex items-center gap-2 bg-[#FF8C00] hover:bg-[#e67e00] text-white font-semibold text-sm rounded-full px-4 py-2">
            <Plus size={16} strokeWidth={3} /> Tambah Website
          </Link>
        </div>

        <label className="mx-5 mt-4 mb-5 h-[44px] bg-gray-100 rounded-xl flex items-center gap-3 px-4 focus-within:ring-2 focus-within:ring-[#F59E0B]">
          <Search size={18} className="text-gray-700 shrink-0" />
          <input
            type="search"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setPage(1) }}
            placeholder="Cari domain..."
            aria-label="Cari domain"
            className="w-full bg-transparent outline-none text-sm text-gray-800 placeholder:text-gray-500"
          />
        </label>

        {notice && <p role="status" className="mx-5 mb-3 text-sm font-medium text-green-700">{notice}</p>}

        <div className="max-lg:overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-[15px]">
            <thead className="bg-gray-100 text-gray-600 border-y border-gray-400">
              <tr>
                <th className="pl-5 py-3 font-normal">Domain</th>
                <th className="py-3 font-normal">Status</th>
                <th className="py-3 font-normal">Jenis</th>
                <th className="py-3 font-normal">PHP</th>
                <th className="py-3 pr-5 font-normal">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((w) => (
                <tr key={w.id} className="border-b border-gray-400 last:border-b-0 text-gray-900">
                  <td className="pl-5 py-3">
                    <span className="inline-flex items-center gap-4">
                      <span className="w-9 h-9 rounded-full bg-gray-200 grid place-items-center text-gray-700"><Globe size={20} /></span>
                      {w.domain}
                    </span>
                  </td>
                  <td className="py-3"><StatusBadge status={w.status} /></td>
                  <td className="py-3"><TypeBadge type={w.type} /></td>
                  <td className="py-3">{w.php}</td>
                  <td className="py-3 pr-5">
                    <div className="relative inline-flex items-center gap-2 bg-gray-200 rounded-full p-1 pr-3">
                      <button onClick={() => setManaging(w)} aria-label={`Kelola ${w.domain}`} className="inline-flex items-center gap-2 bg-white rounded-full pl-2 pr-4 py-1 text-sm hover:bg-orange-50">
                        <Settings size={16} /> Kelola
                      </button>
                      <button aria-label={`Menu ${w.domain}`} aria-haspopup="menu" aria-expanded={menuId === w.id} onClick={() => setMenuId(menuId === w.id ? null : w.id)} className="text-gray-900">
                        <EllipsisVertical size={16} />
                      </button>

                      {menuId === w.id && (
                        <>
                          <button aria-hidden="true" tabIndex={-1} className="fixed inset-0 z-10 cursor-default" onClick={() => setMenuId(null)} />
                          <div role="menu" className="absolute right-0 top-11 z-20 w-40 bg-white border border-gray-300 rounded-lg shadow-lg py-1 text-sm">
                            <button role="menuitem" className="w-full text-left px-4 py-2 hover:bg-gray-100" onClick={() => toggleStatus(w)}>
                              {w.status === 'active' ? 'Nonaktifkan' : 'Aktifkan'}
                            </button>
                            <button role="menuitem" className="w-full text-left px-4 py-2 text-red-600 hover:bg-red-50" onClick={() => remove(w)}>
                              Hapus
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {failed && <p role="alert" className="px-5 py-4 text-sm text-red-600">Data website tidak bisa dimuat. Coba lagi nanti.</p>}
        {!failed && !sites && <p role="status" className="px-5 py-4 text-sm text-gray-500">Memuat data...</p>}
        {sites && rows.length === 0 && (
          <p role="status" className="px-5 py-4 text-sm text-gray-500">
            {all.length === 0 ? 'Belum ada website.' : 'Tidak ada website yang cocok dengan pencarian.'}
          </p>
        )}

        <div className="flex items-center justify-between gap-3 flex-wrap px-5 py-4 border-t border-gray-400 text-gray-800">
          <p className="list-item list-disc list-inside text-[15px]">
            {filtered.length === 0
              ? 'Menampilkan 0 data'
              : `Menampilkan ${start + 1}-${start + rows.length} dari ${filtered.length} data`}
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
          site={managing}
          onClose={() => setManaging(null)}
          onSaved={(msg) => { setManaging(null); reload(msg) }}
        />
      )}
    </div>
  )
}