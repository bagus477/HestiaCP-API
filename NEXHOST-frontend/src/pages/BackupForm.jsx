import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Archive, ArrowLeft, CircleCheck } from 'lucide-react'

import { BACKUP_COMPONENTS, createBackup } from '../services/backups'
import { getUsers } from '../services/users'

export default function BackupForm() {
  const navigate = useNavigate()
  const [user, setUser] = useState('')
  const [users, setUsers] = useState(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let cancelled = false
    getUsers()
      .then((list) => !cancelled && setUsers(list))
      .catch(() => !cancelled && setUsers([]))
    return () => {
      cancelled = true
    }
  }, [])

  const submit = async (e) => {
    e.preventDefault()
    if (!user) return setError('Pilih pengguna yang akan dicadangkan.')
    setError('')
    setSaving(true)
    try {
      const backup = await createBackup({ user })
      navigate('/backups', { state: { notice: `Backup "${backup.file}" berhasil dibuat.` } })
    } catch (err) {
      setError(err.message || 'Gagal membuat backup.')
      setSaving(false)
    }
  }

  const heading = 'block text-sm font-bold text-gray-950 mb-2'

  return (
    <div>
      <h1 className="flex items-center gap-3 text-gray-900">
        <Archive size={24} />
        <Link to="/backups" className="text-2xl font-semibold hover:text-orange-600">Backup Management</Link>
        <span aria-hidden="true" className="text-xs">▶</span>
        <span className="text-lg font-semibold">Menambahkan Backup</span>
      </h1>

      <Link to="/backups" className="inline-flex items-center gap-2 mt-3 ml-9 text-gray-500 hover:text-gray-800 text-sm">
        <ArrowLeft size={16} />
        kembali ke menu Backup Management
      </Link>

      <div className="flex items-center gap-3 mt-4 mb-3 ml-2">
        <Archive size={28} className="text-[#F59E0B]" />
        <h2 className="text-lg font-bold text-gray-950">Buat Backup Baru</h2>
      </div>

      <form onSubmit={submit} noValidate className="bg-white border border-gray-400 rounded-2xl shadow-md p-4 sm:p-5 space-y-5">
        <label className="block">
          <span className={heading}>1. Pilih Pengguna</span>
          <select
            value={user}
            onChange={(e) => setUser(e.target.value)}
            disabled={!users}
            className={`w-full h-[54px] border border-gray-900 rounded-lg px-5 text-[15px] bg-white outline-none focus:border-[#F59E0B] focus:ring-[3px] focus:ring-[#F59E0B]/20 ${user ? 'text-gray-900' : 'text-gray-500!'}`}
          >
            <option value="" disabled>{users ? 'Pengguna' : 'Memuat pengguna...'}</option>
            {(users ?? []).map((u) => <option key={u.id} value={u.username}>{u.username}</option>)}
          </select>
          {users && users.length === 0 && (
            <span className="block mt-1 text-sm text-gray-600">
              Belum ada pengguna. <Link to="/users/new" className="text-orange-600 underline">Tambahkan pengguna</Link> terlebih dahulu.
            </span>
          )}
        </label>

        <section aria-labelledby="bk-type">
          <h3 id="bk-type" className={heading}>2. Jenis Backup</h3>
          <div className="border border-orange-400 rounded-lg px-5 py-4">
            <div className="flex items-center gap-3">
              <CircleCheck size={20} className="text-orange-500" />
              <p className="text-lg font-semibold text-gray-950">Full Backup</p>
              <span className="ml-auto bg-green-300 text-gray-900 text-xs font-bold rounded-full px-8 py-1">Dipilih</span>
            </div>
            <p className="mt-2 ml-8 text-sm text-gray-600">Mencadangkan seluruh data akun pengguna dalam satu arsip.</p>
          </div>
        </section>

        <section aria-labelledby="bk-components">
          <h3 id="bk-components" className={heading}>3. Komponen Full Backup</h3>
          <ul className="border border-orange-400 rounded-lg px-5 py-4 space-y-4">
            {BACKUP_COMPONENTS.map((c) => (
              <li key={c.name} className="grid grid-cols-[minmax(150px,1fr)_2fr] gap-4 items-center text-[15px]">
                <span className="flex items-center gap-3 text-gray-950"><CircleCheck size={20} className="text-orange-500 shrink-0" /> {c.name}</span>
                <span className="text-gray-800">{c.description}</span>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="bk-storage">
          <h3 id="bk-storage" className={heading}>4. Lokasi Penyimpanan</h3>
          <div className="border border-gray-900 rounded-lg px-5 py-4 grid grid-cols-[minmax(150px,1fr)_2fr] gap-4 text-[15px] text-gray-950">
            <span>Penyimpanan Lokal (Server)</span>
            <span className="text-gray-800">Backup akan disimpan pada penyimpanan server.</span>
          </div>
        </section>

        {error && <p role="alert" className="text-sm font-medium text-red-600">{error}</p>}

        <div className="flex justify-end gap-3">
          <button type="button" onClick={() => navigate('/backups')} className="px-6 py-2 rounded-lg bg-gray-300 hover:bg-gray-400 text-sm font-bold text-gray-950">
            Batal
          </button>
          <button type="submit" disabled={saving} className="px-5 py-2 rounded-lg bg-[#FFA94D] hover:bg-[#F59E0B] text-sm font-bold text-white disabled:opacity-60">
            {saving ? 'Membuat backup...' : 'Generate Backup'}
          </button>
        </div>
      </form>
    </div>
  )
}