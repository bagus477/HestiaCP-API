import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Users as UsersIcon,
  Check,
  X,
  Database,
  Plus,
  Search,
  Eye,
  Pencil,
  EllipsisVertical,
  CircleX,
} from 'lucide-react'

import { getUsers, setUserStatus, deleteUser } from '../services/users'

const PAGE_SIZE = 10

const formatSize = (mb) => {
  if (mb >= 1024) return `${parseFloat((mb / 1024).toFixed(1))} GB`
  return `${mb} MB`
}

const formatDate = (iso) => {
  const [y, m, d] = iso.split('-')
  return `${d}/${m}/${y.slice(2)}`
}

function StatusBadge({ status }) {
  return status === 'active' ? (
    <span className="inline-flex items-center gap-1.5 bg-green-100 text-green-800 text-[11px] italic font-bold rounded-full px-3 py-1">
      <span className="w-1.5 h-1.5 rounded-full bg-green-800" /> Aktif
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 bg-red-100 text-red-800 text-[11px] italic font-bold rounded-full px-3 py-1">
      <CircleX size={12} /> Ditangguhkan
    </span>
  )
}

function SummaryCard({ title, value, children }) {
  return (
    <div className="bg-white border border-gray-400 rounded-2xl shadow-md px-4 py-3">
      <p className="text-gray-600 font-semibold text-[15px]">{title}</p>
      <div className="flex items-center justify-between mt-3">
        <span className="text-2xl font-bold text-gray-900">{value}</span>
        {children}
      </div>
    </div>
  )
}

function DetailDialog({ user, onClose }) {
  const rows = [
    ['Username', user.username],
    ['Email', user.email],
    ['Paket Hosting', user.plan],
    ['Domain Utama', user.domain],
    ['Disk Usage', `${formatSize(user.diskUsed)} / ${user.diskQuota} GB`],
    ['Bandwidth', `${user.bandwidth} GB`],
    ['Status', user.status === 'active' ? 'Aktif' : 'Ditangguhkan'],
    ['Dibuat', formatDate(user.createdAt)],
  ]
  return (
    <div className="fixed inset-0 z-[60] bg-black/40 grid place-items-center p-4" onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="detail-title" className="bg-white rounded-2xl shadow-xl w-full max-w-[420px] p-6">
        <h2 id="detail-title" className="text-xl font-bold mb-4">Detail Pengguna</h2>
        <dl className="text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="grid grid-cols-[130px_1fr] py-2 border-t border-gray-200">
              <dt className="text-gray-500">{k}</dt>
              <dd className="font-semibold text-gray-900 break-all">{v}</dd>
            </div>
          ))}
        </dl>
        <div className="flex justify-end mt-4">
          <button autoFocus onClick={onClose} className="px-5 py-2 rounded-full bg-[#F59E0B] hover:bg-[#de8500] text-white font-bold">
            Tutup
          </button>
        </div>
      </div>
    </div>
  )
}

export default function Users() {
  const navigate = useNavigate()
  const location = useLocation()

  const [users, setUsers] = useState(null)
  const [failed, setFailed] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState(() => new Set())
  const [menuId, setMenuId] = useState(null)
  const [detail, setDetail] = useState(null)
  const [notice, setNotice] = useState(location.state?.notice ?? '')

  useEffect(() => {
    let cancelled = false
    getUsers()
      .then((d) => !cancelled && setUsers(d))
      .catch(() => !cancelled && setFailed(true))
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  // hapus state di history supaya pesan tidak muncul lagi setelah refresh
  useEffect(() => {
    if (location.state?.notice) navigate(location.pathname, { replace: true, state: null })
  }, [location, navigate])

  const all = users ?? []
  const keyword = query.trim().toLowerCase()
  const filtered = all.filter((u) => u.username.toLowerCase().includes(keyword))
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const current = Math.min(page, pageCount)
  const start = (current - 1) * PAGE_SIZE
  const rows = filtered.slice(start, start + PAGE_SIZE)

  const active = all.filter((u) => u.status === 'active').length
  const suspended = all.length - active
  const plans = new Set(all.map((u) => u.plan)).size

  const allChecked = rows.length > 0 && rows.every((u) => selected.has(u.id))
  const toggleAll = () => {
    const next = new Set(selected)
    rows.forEach((u) => (allChecked ? next.delete(u.id) : next.add(u.id)))
    setSelected(next)
  }
  const toggleOne = (id) => {
    const next = new Set(selected)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setSelected(next)
  }

  const toggleStatus = async (u) => {
    setMenuId(null)
    const next = u.status === 'active' ? 'suspended' : 'active'
    await setUserStatus(u.id, next)
    setNotice(`Pengguna "${u.username}" ${next === 'active' ? 'diaktifkan' : 'ditangguhkan'}.`)
    setReloadKey((k) => k + 1)
  }

  const remove = async (u) => {
    setMenuId(null)
    if (!window.confirm(`Hapus pengguna "${u.username}"? Tindakan ini tidak bisa dibatalkan.`)) return
    await deleteUser(u.id)
    setSelected((s) => {
      const next = new Set(s)
      next.delete(u.id)
      return next
    })
    setNotice(`Pengguna "${u.username}" dihapus.`)
    setReloadKey((k) => k + 1)
  }

  const iconBtn = 'w-[30px] h-[30px] grid place-items-center border border-gray-500 rounded-lg text-gray-700 hover:bg-gray-100'

  return (
    <div>
      <h1 className="flex items-center gap-3 text-2xl font-semibold text-gray-900">
        <UsersIcon size={22} />
        Users Management
      </h1>
      <p className="text-gray-500 mt-2 text-sm">Kelola dan pantau akun pengguna hosting Anda.</p>

      {/* Ringkasan */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-5">
        <SummaryCard title="Total Pengguna" value={all.length}>
          <span className="w-9 h-9 rounded-full bg-[#F5A623] text-white grid place-items-center"><UsersIcon size={20} /></span>
        </SummaryCard>
        <SummaryCard title="Pengguna Aktif" value={active}>
          <span className="w-9 h-9 rounded-full bg-green-500 text-white grid place-items-center"><Check size={22} strokeWidth={3} /></span>
        </SummaryCard>
        <SummaryCard title="Ditangguhkan" value={suspended}>
          <span className="w-9 h-9 rounded-full bg-red-500 text-white grid place-items-center"><X size={22} strokeWidth={3} /></span>
        </SummaryCard>
        <SummaryCard title="Paket Hosting" value={plans}>
          <Database size={34} className="text-gray-900" />
        </SummaryCard>
      </div>

      {/* Daftar pengguna */}
      <section className="mt-6 bg-white border border-gray-400 rounded-2xl">
        <div className="flex items-center gap-3 px-5 pt-5">
          <UsersIcon size={30} className="text-[#F59E0B]" />
          <h2 className="font-bold text-lg text-gray-950">Daftar Pengguna</h2>
          <Link to="/users/new" className="ml-auto inline-flex items-center gap-2 bg-[#FF8C00] hover:bg-[#e67e00] text-white font-semibold text-sm rounded-full px-4 py-2">
            <Plus size={16} strokeWidth={3} /> Tambah Pengguna
          </Link>
        </div>

        <label className="mx-5 mt-4 mb-5 h-[44px] bg-gray-100 rounded-xl flex items-center gap-3 px-4 focus-within:ring-2 focus-within:ring-[#F59E0B]">
          <Search size={18} className="text-gray-700 shrink-0" />
          <input
            type="search"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setPage(1) }}
            placeholder="Cari username..."
            aria-label="Cari username"
            className="w-full bg-transparent outline-none text-sm text-gray-800 placeholder:text-gray-500"
          />
        </label>

        {notice && (
          <p role="status" className="mx-5 mb-3 text-sm font-medium text-green-700">{notice}</p>
        )}

        <div className="max-lg:overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-[15px]">
            <thead className="bg-gray-100 text-gray-600 border-y border-gray-400">
              <tr>
                <th className="w-12 pl-5 py-3 font-normal">
                  <input type="checkbox" checked={allChecked} onChange={toggleAll} aria-label="Pilih semua" className="w-5 h-5 accent-[#F59E0B]" />
                </th>
                <th className="py-3 font-normal">Username</th>
                <th className="py-3 font-normal">Paket Hosting</th>
                <th className="py-3 font-normal">Disk Usage</th>
                <th className="py-3 font-normal">Status</th>
                <th className="py-3 font-normal">Dibuat</th>
                <th className="py-3 pr-5 font-normal">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((u) => (
                <tr key={u.id} className="border-b border-gray-400 last:border-b-0 text-gray-900">
                  <td className="pl-5 py-3">
                    <input type="checkbox" checked={selected.has(u.id)} onChange={() => toggleOne(u.id)} aria-label={`Pilih ${u.username}`} className="w-5 h-5 accent-[#F59E0B]" />
                  </td>
                  <td className="py-3">{u.username}</td>
                  <td className="py-3">{u.plan}</td>
                  <td className="py-3 whitespace-nowrap">{formatSize(u.diskUsed)} / {u.diskQuota} GB</td>
                  <td className="py-3"><StatusBadge status={u.status} /></td>
                  <td className="py-3">{formatDate(u.createdAt)}</td>
                  <td className="py-3 pr-5">
                    <div className="relative flex items-center gap-1.5">
                      <button className={iconBtn} aria-label={`Lihat ${u.username}`} onClick={() => setDetail(u)}><Eye size={16} /></button>
                      <button className={iconBtn} aria-label={`Edit ${u.username}`} onClick={() => navigate(`/users/${u.id}/edit`)}><Pencil size={16} /></button>
                      <button className={iconBtn} aria-label={`Menu ${u.username}`} aria-haspopup="menu" aria-expanded={menuId === u.id} onClick={() => setMenuId(menuId === u.id ? null : u.id)}>
                        <EllipsisVertical size={16} />
                      </button>

                      {menuId === u.id && (
                        <>
                          <button aria-hidden="true" tabIndex={-1} className="fixed inset-0 z-10 cursor-default" onClick={() => setMenuId(null)} />
                          <div role="menu" className="absolute right-0 top-9 z-20 w-40 bg-white border border-gray-300 rounded-lg shadow-lg py-1 text-sm">
                            <button role="menuitem" className="w-full text-left px-4 py-2 hover:bg-gray-100" onClick={() => toggleStatus(u)}>
                              {u.status === 'active' ? 'Tangguhkan' : 'Aktifkan'}
                            </button>
                            <button role="menuitem" className="w-full text-left px-4 py-2 text-red-600 hover:bg-red-50" onClick={() => remove(u)}>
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

        {failed && <p role="alert" className="px-5 py-4 text-sm text-red-600">Data pengguna tidak bisa dimuat. Coba lagi nanti.</p>}
        {!failed && !users && <p role="status" className="px-5 py-4 text-sm text-gray-500">Memuat data...</p>}
        {users && rows.length === 0 && (
          <p role="status" className="px-5 py-4 text-sm text-gray-500">
            {all.length === 0 ? 'Belum ada pengguna.' : 'Tidak ada pengguna yang cocok dengan pencarian.'}
          </p>
        )}

        <div className="flex items-center justify-between gap-3 flex-wrap px-5 py-4 border-t border-gray-400 text-gray-800">
          <p className="list-item list-disc list-inside text-[15px]">
            {filtered.length === 0
              ? 'Menampilkan 0 pengguna'
              : `Menampilkan ${start + 1}-${start + rows.length} dari ${filtered.length} pengguna`}
            {selected.size > 0 && ` · ${selected.size} dipilih`}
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

      {detail && <DetailDialog user={detail} onClose={() => setDetail(null)} />}
    </div>
  )
}