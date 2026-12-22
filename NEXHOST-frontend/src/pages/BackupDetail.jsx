import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Archive, Eye, ArrowLeft, ChevronRight, CircleCheck } from 'lucide-react'

import { formatSize, formatDateLong } from '../utils/format'
import { getBackup } from '../services/backups'

function InfoCard({ title, children }) {
  return (
    <div className="border border-gray-900 rounded-lg px-5 py-4 min-h-[94px]">
      <p className="font-bold text-gray-950">{title}</p>
      <p className="mt-3 text-sm text-gray-900 break-all">{children}</p>
    </div>
  )
}

export default function BackupDetail() {
  const { id } = useParams()
  const [backup, setBackup] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    getBackup(id)
      .then((b) => !cancelled && setBackup(b))
      .catch((e) => !cancelled && setError(e.message))
    return () => {
      cancelled = true
    }
  }, [id])

  return (
    <div>
      <h1 className="flex items-center gap-3 text-gray-900">
        <Archive size={24} />
        <Link to="/backups" className="text-2xl font-semibold hover:text-orange-600">Backup Management</Link>
        <span aria-hidden="true" className="text-xs">▶</span>
        <span className="text-lg font-semibold">Detail Backup</span>
      </h1>

      <Link to="/backups" className="inline-flex items-center gap-2 mt-3 ml-9 text-gray-500 hover:text-gray-800 text-sm">
        <ArrowLeft size={16} />
        kembali ke menu Backup Management
      </Link>

      <div className="flex items-center gap-3 mt-4 mb-3 ml-2">
        <span className="w-9 h-9 rounded-lg border border-orange-400 text-orange-500 grid place-items-center"><Eye size={20} /></span>
        <h2 className="text-lg font-bold text-gray-950">Detail Backup</h2>
      </div>

      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      {!backup && !error && <p role="status" className="text-sm text-gray-500">Memuat data...</p>}

      {backup && (
        <section className="bg-white border border-gray-400 rounded-2xl shadow-md p-5">
          <h3 className="flex items-center gap-2 font-bold text-sm text-gray-950">
            Informasi Detail <ChevronRight size={14} />
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-8 mt-5">
            <InfoCard title="Nama File Backup">{backup.file}</InfoCard>
            <InfoCard title="Nama Pengguna">{backup.user}</InfoCard>
            <InfoCard title="Jenis Backup">
              <span className="inline-flex items-center gap-2"><CircleCheck size={18} className="text-orange-500" /> {backup.type}</span>
            </InfoCard>
            <InfoCard title="Ukuran File">{formatSize(backup.sizeMb)}</InfoCard>
            <InfoCard title="Tanggal Dibuat">{formatDateLong(backup.createdAt)}</InfoCard>
            <InfoCard title="Format File">{backup.file.split('.').pop().toUpperCase()}</InfoCard>
          </div>
        </section>
      )}
    </div>
  )
}