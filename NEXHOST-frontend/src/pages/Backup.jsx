import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Archive, HardDrive, Plus, Search, Eye, Download, Trash2 } from 'lucide-react'

import ConfirmDialog from '../components/ConfirmDialog'
import { formatSize, formatDateLong, downloadBlob } from '../utils/format'
import { makeTar } from '../utils/tar'
import { getBackups, deleteBackup } from '../services/backups'

const PAGE_SIZE = 4

function SummaryCard({ title, value, icon: Icon }) {
  return (
    <div className="bg-white border border-gray-400 rounded-2xl shadow-md px-4 py-3">
      <p className="text-gray-600 font-semibold text-[15px]">{title}</p>
      <div className="flex items-center gap-4 mt-2">
        <Icon size={34} className="text-[#F59E0B]" />
        <span className="text-2xl font-bold text-gray-950">{value}</span>
      </div>
    </div>
  )
}

export default function Backups() {
  const navigate = useNavigate()
  const location = useLocation()

  const [items, setItems] = useState(null)
  const [failed, setFailed] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [removeTarget, setRemoveTarget] = useState(null)
  const [removing, setRemoving] = useState(false)
  const [notice, setNotice] = useState(location.state?.notice ?? '')

  useEffect(() => {
    let cancelled = false
    getBackups()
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
  const filtered = all.filter((b) => b.file.toLowerCase().includes(keyword) || b.user.toLowerCase().includes(keyword))
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const current = Math.min(page, pageCount)
  const start = (current - 1) * PAGE_SIZE
  const rows = filtered.slice(start, start + PAGE_SIZE)
  const totalSize = all.reduce((sum, b) => sum + b.sizeMb, 0)

  // File .tar dummy yang valid (berisi README) sampai backend tersedia
  const download = (b) => {
    const readme = [
      'Ini adalah arsip backup contoh dari NexHost (mode dummy).',
      `Pengguna : ${b.user}`,
      `Jenis    : ${b.type}`,
      `Dibuat   : ${b.createdAt}`,
      '',
    ].join('\n')
    downloadBlob(b.file, new Blob([makeTar([{ name: 'README.txt', content: readme }])], { type: 'application/x-tar' }))
    setNotice(`Unduhan "${b.file}" dimulai.`)
  }

  const confirmRemove = async () => {
    setRemoving(true)
    await deleteBackup(removeTarget.id)
    const file = removeTarget.file
    setRemoving(false)
    setRemoveTarget(null)
    setNotice(`Backup "${file}" dihapus.`)
    setReloadKey((k) => k + 1)
  }

  const iconBtn = 'w-10 h-10 grid place-items-center border border-gray-400 rounded-lg hover:bg-gray-100'

  return (
    <div>
      <h1 className="flex items-center gap-3 text-2xl font-semibold text-gray-900">
        <Archive size={24} />
        Backup Management
      </h1>
      <p className="text-gray-500 mt-2 text-sm">Kelola dan pulihkan cadangan data pengguna.</p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mt-5">
        <SummaryCard title="Total Backup" value={all.length} icon={Archive} />
        <SummaryCard title="Total Ukuran" value={formatSize(totalSize)} icon={HardDrive} />
      </div>

      <section className="mt-6 bg-white border border-gray-400 rounded-2xl p-5">
        <Link to="/backups/new" className="flex items-center justify-center gap-2 h-[48px] rounded-lg bg-[#FFA033] hover:bg-[#F59E0B] text-white font-semibold shadow-md">
          <Plus size={16} strokeWidth={3} /> Buat Backup
        </Link>

        <label className="mt-4 h-[44px] bg-gray-100 rounded-xl flex items-center gap-3 px-4 focus-within:ring-2 focus-within:ring-[#F59E0B]">
          <Search size={18} className="text-gray-700 shrink-0" />
          <input
            type="search"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setPage(1) }}
            placeholder="Cari nama arsip atau pengguna..."
            aria-label="Cari nama arsip atau pengguna"
            className="w-full bg-transparent outline-none text-sm text-gray-800 placeholder:text-gray-500"
          />
        </label>

        <h2 className="flex items-center gap-3 mt-5 font-bold text-lg text-gray-950">
          <Archive size={28} className="text-[#F59E0B]" />
          Daftar Backup
        </h2>

        {notice && <p role="status" className="mt-3 text-sm font-medium text-green-700">{notice}</p>}
        {failed && <p role="alert" className="mt-3 text-sm text-red-600">Data backup tidak bisa dimuat. Coba lagi nanti.</p>}
        {!failed && !items && <p role="status" className="mt-3 text-sm text-gray-500">Memuat data...</p>}
        {items && rows.length === 0 && (
          <p role="status" className="mt-3 text-sm text-gray-500">
            {all.length === 0 ? 'Belum ada backup.' : 'Tidak ada backup yang cocok dengan pencarian.'}
          </p>
        )}

        <ul className="mt-3 space-y-2">
          {rows.map((b) => (
            <li key={b.id}>
              <div className="flex items-center justify-between px-1 pb-1.5">
                <p className="text-sm font-semibold text-gray-600">{b.file}</p>
                <span className="bg-green-400 text-gray-900 text-xs font-bold rounded-full px-8 py-0.5">Tersedia</span>
              </div>

              <div className="flex items-center gap-4 flex-wrap border border-gray-900 rounded-lg px-4 py-3">
                <div className="flex-1 min-w-[200px]">
                  <p className="font-bold text-gray-950">Pengguna : {b.user}</p>
                  <p className="text-[15px] font-bold text-gray-600 mt-1">Size {formatSize(b.sizeMb)} - {formatDateLong(b.createdAt)}</p>
                </div>

                <div className="flex items-center gap-3 pl-4 border-l-2 border-gray-300">
                  <button className={iconBtn} aria-label={`Detail ${b.file}`} onClick={() => navigate(`/backups/${b.id}`)}><Eye size={20} className="text-gray-700" /></button>
                  <button className={iconBtn} aria-label={`Unduh ${b.file}`} onClick={() => download(b)}><Download size={20} className="text-gray-700" /></button>
                  <button className={`${iconBtn} hover:bg-red-50`} aria-label={`Hapus ${b.file}`} onClick={() => setRemoveTarget(b)}><Trash2 size={20} className="text-red-600" /></button>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <div className="mt-5 flex items-center justify-between gap-3 flex-wrap text-gray-800">
          <p className="ml-3 list-item list-disc list-inside text-[15px]">
            {filtered.length === 0
              ? 'Menampilkan 0 dari daftar backup'
              : `Menampilkan ${start + 1}-${start + rows.length} dari ${filtered.length} backup`}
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

      {removeTarget && (
        <ConfirmDialog
          title="Hapus Backup?"
          note="File backup yang dihapus tidak dapat dipulihkan."
          confirmLabel="Hapus Backup"
          busy={removing}
          onConfirm={confirmRemove}
          onCancel={() => setRemoveTarget(null)}
        >
          <p>Apakah kamu yakin ingin menghapus file backup ini?</p>
          <p className="font-bold text-gray-900">{removeTarget.file}</p>
          <p className="font-semibold">Pengguna: {removeTarget.user} · Ukuran: {formatSize(removeTarget.sizeMb)}</p>
        </ConfirmDialog>
      )}
    </div>
  )
}