
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Database,
  Users as UsersIcon,
  HardDrive,
  Plus,
  Search,
  Eye,
  Download,
  Trash2,
  CircleX,
} from 'lucide-react'

import ConfirmDialog from '../components/ConfirmDialog'
import { formatSize, formatDateLong, downloadBlob } from '../utils/format'
import {
  getDatabases,
  setDatabaseStatus,
  deleteDatabase,
} from '../services/databases'

const PAGE_SIZE = 4

function SummaryCard({ title, value, icon: Icon }) {
  return (
    <div className="min-h-[96px] bg-white border border-gray-300 rounded-2xl shadow-md px-5 py-3">
      <p className="text-gray-600 font-semibold text-[17px]">
        {title}
      </p>

      <div className="flex items-center gap-3 mt-2">
        <Icon size={32} className="text-[#F5A000]" />
        <span className="text-2xl font-bold text-gray-950">
          {value}
        </span>
      </div>
    </div>
  )
}

function StatusBadge({ status }) {
  return status === 'active' ? (
    <span className="inline-flex items-center justify-center gap-2 bg-green-100 text-green-800 text-sm italic font-bold rounded-full px-4 py-2 whitespace-nowrap">
      <span className="w-2 h-2 rounded-full bg-green-700" />
      Aktif
    </span>
  ) : (
    <span className="inline-flex items-center justify-center gap-2 bg-red-100 text-red-700 text-sm italic font-bold rounded-full px-4 py-2 whitespace-nowrap">
      <CircleX size={15} />
      Ditangguhkan
    </span>
  )
}

function Modal({ labelledBy, onClose, children }) {
  return (
    <div
      className="fixed inset-0 z-[60] bg-black/40 grid place-items-center p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      onKeyDown={(e) => e.key === 'Escape' && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        className="bg-white rounded-2xl shadow-xl w-full max-w-[420px] p-6"
      >
        {children}
      </div>
    </div>
  )
}

function DetailDialog({ db, onClose, onToggleStatus }) {
  const rows = [
    ['Nama Database', db.name],
    ['User', db.user],
    ['Host', db.host],
    ['Tipe', db.type],
    ['Ukuran', formatSize(db.sizeMb)],
    ['Status', db.status === 'active' ? 'Aktif' : 'Ditangguhkan'],
    ['Dibuat', formatDateLong(db.createdAt)],
  ]

  return (
    <Modal labelledBy="db-detail-title" onClose={onClose}>
      <h2 id="db-detail-title" className="text-xl font-bold mb-4">
        Detail Database
      </h2>

      <dl className="text-sm">
        {rows.map(([key, value]) => (
          <div
            key={key}
            className="grid grid-cols-[130px_1fr] py-2 border-t border-gray-200"
          >
            <dt className="text-gray-500">{key}</dt>
            <dd className="font-semibold text-gray-900 break-all">
              {value}
            </dd>
          </div>
        ))}
      </dl>

      <div className="flex items-center gap-3 mt-4">
        <button
          onClick={onToggleStatus}
          className="mr-auto px-4 py-2 rounded-full border border-gray-400 font-semibold hover:bg-gray-100"
        >
          {db.status === 'active' ? 'Tangguhkan' : 'Aktifkan'}
        </button>

        <button
          onClick={onClose}
          className="px-5 py-2 rounded-full bg-[#F59E0B] hover:bg-[#de8500] text-white font-bold"
        >
          Tutup
        </button>
      </div>
    </Modal>
  )
}

export default function Databases() {
  const navigate = useNavigate()
  const location = useLocation()

  const [items, setItems] = useState(null)
  const [failed, setFailed] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [detail, setDetail] = useState(null)
  const [removeTarget, setRemoveTarget] = useState(null)
  const [removing, setRemoving] = useState(false)
  const [notice, setNotice] = useState(location.state?.notice ?? '')

  useEffect(() => {
    let cancelled = false

    setFailed(false)

    getDatabases()
      .then((data) => {
        if (!cancelled) setItems(data)
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })

    return () => {
      cancelled = true
    }
  }, [reloadKey])

  useEffect(() => {
    if (location.state?.notice) {
      navigate(location.pathname, {
        replace: true,
        state: null,
      })
    }
  }, [location, navigate])

  const all = items ?? []
  const keyword = query.trim().toLowerCase()

  const filtered = all.filter(
    (db) =>
      db.name.toLowerCase().includes(keyword) ||
      db.user.toLowerCase().includes(keyword)
  )

  const pageCount = Math.max(
    1,
    Math.ceil(filtered.length / PAGE_SIZE)
  )

  const current = Math.min(page, pageCount)
  const start = (current - 1) * PAGE_SIZE
  const rows = filtered.slice(start, start + PAGE_SIZE)

  const totalUsers = new Set(all.map((db) => db.user)).size

  const totalStorage = all.reduce(
    (sum, db) => sum + db.sizeMb,
    0
  )

  const reload = (message) => {
    if (message) setNotice(message)
    setReloadKey((key) => key + 1)
  }

  const exportDb = (db) => {
    const sql = [
      '-- NexHost database dump (contoh)',
      `-- Database: ${db.name} | Tipe: ${db.type} | Host: ${db.host}`,
      `-- Dibuat: ${new Date().toISOString()}`,
      '',
      `CREATE DATABASE IF NOT EXISTS \`${db.name}\`;`,
      `USE \`${db.name}\`;`,
      '',
      '-- Data contoh. Isi tabel akan tersedia setelah terhubung ke server.',
      '',
    ].join('\n')

    downloadBlob(
      `${db.name}.sql`,
      new Blob([sql], { type: 'application/sql' })
    )

    setNotice(`Ekspor "${db.name}.sql" dimulai.`)
  }

  const toggleStatus = async (db) => {
    const next =
      db.status === 'active' ? 'suspended' : 'active'

    await setDatabaseStatus(db.id, next)

    setDetail(null)

    reload(
      `Database "${db.name}" ${
        next === 'active' ? 'diaktifkan' : 'ditangguhkan'
      }.`
    )
  }

  const confirmRemove = async () => {
    if (!removeTarget) return

    setRemoving(true)

    try {
      await deleteDatabase(removeTarget.id)

      const name = removeTarget.name

      setRemoving(false)
      setRemoveTarget(null)

      reload(`Database "${name}" berhasil dihapus.`)
    } catch {
      setRemoving(false)
      setNotice('Gagal menghapus database. Silakan coba lagi.')
    }
  }

  const iconBtn =
    'w-10 h-10 grid place-items-center border border-gray-300 rounded-lg hover:bg-gray-100 transition-colors shrink-0'

  return (
    <div className="w-full">

      {/* PAGE HEADER */}
      <div className="flex items-center gap-3">
        <Database
          size={26}
          strokeWidth={2.8}
          className="text-gray-950 shrink-0"
        />

        <h1 className="text-2xl sm:text-[28px] font-semibold text-gray-950">
          Database Management
        </h1>
      </div>

      <p className="text-gray-500 mt-1 text-base">
        Kelola database dan akun database pengguna.
      </p>

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-5">

        <SummaryCard
          title="Total Database"
          value={all.length}
          icon={Database}
        />

        <SummaryCard
          title="Total DB User"
          value={totalUsers}
          icon={UsersIcon}
        />

        <SummaryCard
          title="Total Storage"
          value={formatSize(totalStorage)}
          icon={HardDrive}
        />

      </div>

      {/* DATABASE LIST */}
      <section className="mt-6 bg-white border border-gray-300 rounded-2xl p-4 sm:p-5">

        {/* SECTION HEADER */}
        <div className="flex items-center gap-3 flex-wrap">

          <Database
            size={30}
            className="text-[#F59E0B] shrink-0"
          />

          <h2 className="font-bold text-xl text-gray-950">
            Daftar Database
          </h2>

          <Link
            to="/database/new"
            className="ml-auto inline-flex items-center justify-center gap-2 bg-[#FF8C00] hover:bg-[#e67e00] text-white font-semibold text-sm rounded-full px-4 py-2.5 transition-colors"
          >
            <Plus size={17} strokeWidth={3} />
            Tambah Database
          </Link>

        </div>

        {/* SEARCH */}
        <label className="mt-4 h-[46px] bg-gray-100 rounded-xl flex items-center gap-3 px-4 focus-within:ring-2 focus-within:ring-[#F59E0B]">

          <Search
            size={20}
            className="text-gray-500 shrink-0"
          />

          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setPage(1)
            }}
            placeholder="Cari nama database atau username..."
            aria-label="Cari nama database atau username"
            className="w-full bg-transparent outline-none text-sm sm:text-base text-gray-800 placeholder:text-gray-500"
          />

        </label>

        {/* NOTIFICATIONS */}
        {notice && (
          <p
            role="status"
            className="mt-4 text-sm font-medium text-green-700"
          >
            {notice}
          </p>
        )}

        {failed && (
          <p role="alert" className="mt-4 text-sm text-red-600">
            Data database tidak bisa dimuat. Coba lagi nanti.
          </p>
        )}

        {!failed && !items && (
          <p role="status" className="mt-4 text-sm text-gray-500">
            Memuat data...
          </p>
        )}

        {items && rows.length === 0 && (
          <p role="status" className="mt-4 text-sm text-gray-500">
            {all.length === 0
              ? 'Belum ada database.'
              : 'Tidak ada database yang cocok dengan pencarian.'}
          </p>
        )}

        {/* DATABASE ITEMS */}
        <ul className="mt-5 space-y-5">

          {rows.map((db) => (

            <li
              key={db.id}
              className="min-h-[134px] flex flex-wrap items-center gap-4 border border-gray-900 rounded-lg px-4 sm:px-5 py-4"
            >

              {/* DATABASE ICON */}
              <span className="w-[60px] h-[60px] rounded-xl bg-blue-100 border border-blue-200 text-blue-600 grid place-items-center shrink-0">
                <Database size={29} />
              </span>

              {/* DATABASE INFORMATION */}
              <div className="flex-1 min-w-[190px]">

                <p className="text-xl sm:text-[23px] font-bold text-gray-950 leading-tight">
                  {db.name}
                </p>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-3 text-sm sm:text-base font-semibold text-gray-600">

                  <span>
                    User: {db.user}
                  </span>

                  <span className="hidden sm:block w-[3px] h-5 bg-gray-300" />

                  <span>
                    Host: {db.host}
                  </span>

                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-sm sm:text-base font-semibold text-gray-600">

                  <span>
                    Type: {db.type}
                  </span>

                  <span className="hidden sm:block w-[3px] h-5 bg-gray-300" />

                  <span>
                    Ukuran: {formatSize(db.sizeMb)}
                  </span>

                </div>

              </div>

              {/* STATUS */}
              <div className="flex justify-start sm:justify-center min-w-[120px]">
                <StatusBadge status={db.status} />
              </div>

              {/* ACTION BUTTONS */}
              <div className="flex items-center justify-center gap-3 sm:gap-4 sm:pl-8 sm:border-l-2 border-gray-300 w-full sm:w-auto">

                <button
                  className={iconBtn}
                  aria-label={`Lihat ${db.name}`}
                  title="Detail Database"
                  onClick={() => setDetail(db)}
                >
                  <Eye size={23} className="text-gray-700" />
                </button>

                <button
                  className={iconBtn}
                  aria-label={`Ekspor ${db.name}`}
                  title="Download Database"
                  onClick={() => exportDb(db)}
                >
                  <Download size={23} className="text-gray-700" />
                </button>

                <button
                  className={`${iconBtn} hover:bg-red-50`}
                  aria-label={`Hapus ${db.name}`}
                  title="Hapus Database"
                  onClick={() => setRemoveTarget(db)}
                >
                  <Trash2 size={23} className="text-red-600" />
                </button>

              </div>

            </li>

          ))}

        </ul>

        {/* PAGINATION */}
        <div className="mt-6 flex items-center justify-between gap-3 flex-wrap text-gray-800">

          <p className="ml-3 list-item list-disc list-inside text-sm sm:text-[15px]">

            {filtered.length === 0
              ? 'Menampilkan 0 database'
              : `Menampilkan ${start + 1}-${start + rows.length} dari ${filtered.length} database`}

          </p>

          <nav
            aria-label="Halaman"
            className="flex items-center gap-2"
          >

            <button
              disabled={current === 1}
              onClick={() => setPage(current - 1)}
              aria-label="Halaman sebelumnya"
              className="w-8 h-8 rounded-md bg-gray-200 font-bold disabled:opacity-50"
            >
              &lt;
            </button>

            {Array.from(
              { length: pageCount },
              (_, i) => i + 1
            ).map((number) => (

              <button
                key={number}
                onClick={() => setPage(number)}
                aria-current={
                  number === current ? 'page' : undefined
                }
                className={`w-8 h-8 rounded-md font-bold ${
                  number === current
                    ? 'bg-[#FF8C00] text-white'
                    : 'bg-gray-200'
                }`}
              >
                {number}
              </button>

            ))}

            <button
              disabled={current === pageCount}
              onClick={() => setPage(current + 1)}
              aria-label="Halaman berikutnya"
              className="w-8 h-8 rounded-md bg-gray-200 font-bold disabled:opacity-50"
            >
              &gt;
            </button>

          </nav>

        </div>

      </section>

      {/* DETAIL MODAL */}
      {detail && (
        <DetailDialog
          db={detail}
          onClose={() => setDetail(null)}
          onToggleStatus={() => toggleStatus(detail)}
        />
      )}

      {/* DELETE MODAL */}
      {removeTarget && (
        <ConfirmDialog
          title="Hapus Database?"
          note="Database yang dihapus tidak dapat dipulihkan."
          confirmLabel="Hapus Database"
          busy={removing}
          onConfirm={confirmRemove}
          onCancel={() => setRemoveTarget(null)}
        >
          <p>
            Apakah kamu yakin ingin menghapus database ini?
          </p>

          <p className="font-bold text-gray-900">
            {removeTarget.name}
          </p>

          <p className="font-semibold">
            User: {removeTarget.user} · Ukuran:{' '}
            {formatSize(removeTarget.sizeMb)}
          </p>
        </ConfirmDialog>
      )}

    </div>
  )
}
